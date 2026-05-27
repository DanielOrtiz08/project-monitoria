import { Router, Request, Response } from 'express';
import multer from 'multer';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const router = Router();

// Student: Apply to a plaza with file uploads (RF-09, RF-10, RF-11)
router.post('/', authMiddleware, roleMiddleware('estudiante'), upload.array('files', 5), async (req: any, res: Response) => {
  try {
    const { plaza_id, documents } = req.body;
    if (!plaza_id) return res.status(400).json({ error: 'Plaza ID is required' });

    const { rows: plazas } = await pool.query('SELECT * FROM monitoria_plazas WHERE id = $1 AND status = $2 AND close_date >= CURRENT_DATE', [plaza_id, 'Abierta']);
    if (plazas.length === 0) return res.status(400).json({ error: 'Plaza is not available for applications' });

    const { rows: existing } = await pool.query('SELECT * FROM applications WHERE plaza_id = $1 AND student_id = $2', [plaza_id, req.user.id]);
    if (existing.length > 0) return res.status(400).json({ error: 'You have already applied to this plaza' });

    const { rows: activeMonitor } = await pool.query('SELECT id FROM monitor_assignments WHERE student_id = $1 AND status = $2 LIMIT 1', [req.user.id, 'Activo']);
    if (activeMonitor.length > 0) return res.status(400).json({ error: 'Ya eres monitor activo y no puedes postularte a otra plaza de monitoria' });

    const plaza = plazas[0];
    const { rows: studentRows } = await pool.query('SELECT gpa FROM users WHERE id = $1', [req.user.id]);
    const student = studentRows[0];
    let isValid = true;
    let validationNotes = '';

    if (plaza.min_gpa && student.gpa < plaza.min_gpa) {
      isValid = false;
      validationNotes += `Promedio insuficiente (requerido: ${plaza.min_gpa}, actual: ${student.gpa}). `;
    }

    const files = req.files as Express.Multer.File[];
    const docList = documents || (files ? files.map(f => f.originalname).join(', ') : '');

    const { rows } = await pool.query(
      `INSERT INTO applications (plaza_id, student_id, documents, status, is_valid, validation_notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [plaza_id, req.user.id, docList, isValid ? 'En Evaluacion' : 'Rechazada', isValid, validationNotes]
    );

    // Save files
    if (files && files.length > 0) {
      for (const f of files) {
        await pool.query(
          `INSERT INTO application_files (application_id, filename, mimetype, size, data) VALUES ($1, $2, $3, $4, $5)`,
          [rows[0].id, f.originalname, f.mimetype, f.size, f.buffer]
        );
      }
    }

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'POSTULAR', 'applications', rows[0].id, `Postulacion a plaza ${plaza_id}`]);

    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [plaza.docente_id, 'Nueva postulacion', `Un estudiante se ha postulado a la plaza de ${plaza.subject}.`]);

    res.status(201).json(rows[0]);
  } catch (err: any) {
    if (err.code === '23505') return res.status(400).json({ error: 'You have already applied to this plaza' });
    res.status(500).json({ error: err.message });
  }
});

// Get files for an application (admin/docente)
router.get('/:id/files', authMiddleware, roleMiddleware('admin', 'docente'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT id, filename, mimetype, size, created_at FROM application_files WHERE application_id = $1', [id]);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Download a specific file
router.get('/:appId/files/:fileId', authMiddleware, roleMiddleware('admin', 'docente'), async (req: any, res: Response) => {
  try {
    const { fileId } = req.params;
    const { rows } = await pool.query('SELECT * FROM application_files WHERE id = $1', [fileId]);
    if (rows.length === 0) return res.status(404).json({ error: 'File not found' });
    const file = rows[0];
    res.setHeader('Content-Type', file.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Student: Check their applications (RF-12)
router.get('/mine', authMiddleware, roleMiddleware('estudiante'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, mp.subject, mp.academic_period, mp.requirements
       FROM applications a JOIN monitoria_plazas mp ON a.plaza_id = mp.id
       WHERE a.student_id = $1 ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Get applications for their plazas (RF-13) - includes file count
router.get('/plaza/:plazaId', authMiddleware, roleMiddleware('docente', 'admin'), async (req: any, res: Response) => {
  try {
    const { plazaId } = req.params;
    const { rows } = await pool.query(
      `SELECT a.*, u.name as student_name, u.email as student_email, u.student_id as student_code, u.gpa as student_gpa, u.phone as student_phone,
        (SELECT COUNT(*) FROM application_files WHERE application_id = a.id) as file_count
       FROM applications a JOIN users u ON a.student_id = u.id
       WHERE a.plaza_id = $1 ORDER BY a.created_at DESC`,
      [plazaId]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Select a student as monitor (RF-14)
router.put('/:id/select', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { rows: apps } = await pool.query(
      `SELECT a.*, mp.docente_id, mp.subject, mp.academic_period, mp.id as plaza_id FROM applications a JOIN monitoria_plazas mp ON a.plaza_id = mp.id WHERE a.id = $1`,
      [id]
    );
    if (apps.length === 0) return res.status(404).json({ error: 'Application not found' });
    const app = apps[0];
    if (app.docente_id !== req.user.id) return res.status(403).json({ error: 'Not your plaza' });

    const { rows } = await pool.query(
      `UPDATE applications SET status = 'Aceptada', updated_at = NOW() WHERE id = $1 RETURNING *`, [id]
    );

    await pool.query(
      `INSERT INTO monitor_assignments (plaza_id, application_id, student_id, docente_id, subject, academic_period)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [app.plaza_id, id, app.student_id, req.user.id, app.subject, app.academic_period]
    );

    await pool.query(
      `UPDATE users
       SET roles = CASE WHEN roles @> ARRAY['monitor']::TEXT[] THEN roles ELSE array_append(roles, 'monitor') END
       WHERE id = $1`,
      [app.student_id]
    );

    await pool.query(
      `UPDATE applications SET status = 'Rechazada', observations = 'Otro candidato fue seleccionado', updated_at = NOW()
       WHERE plaza_id = $1 AND id != $2 AND status = 'En Evaluacion'`,
      [app.plaza_id, id]
    );

    const { rows: allApps } = await pool.query('SELECT student_id, status FROM applications WHERE plaza_id = $1', [app.plaza_id]);
    for (const a of allApps) {
      const msg = a.status === 'Aceptada'
        ? `Felicitaciones! Has sido seleccionado como monitor para ${app.subject}.`
        : `La plaza de ${app.subject} ha sido asignada a otro candidato. Gracias por tu interes.`;
      await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
        [a.student_id, 'Resultado de Postulacion', msg]);
    }

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'SELECCIONAR_MONITOR', 'applications', id, `Estudiante ${app.student_id} seleccionado como monitor`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Reject an application
router.put('/:id/reject', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { observations } = req.body;
    const { rows: apps } = await pool.query(
      `SELECT a.*, mp.docente_id FROM applications a JOIN monitoria_plazas mp ON a.plaza_id = mp.id WHERE a.id = $1`,
      [id]
    );
    if (apps.length === 0) return res.status(404).json({ error: 'Application not found' });
    if (apps[0].docente_id !== req.user.id) return res.status(403).json({ error: 'Not your plaza' });

    const { rows } = await pool.query(
      `UPDATE applications SET status = 'Rechazada', observations = COALESCE($1, ''), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [observations, id]
    );

    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [apps[0].student_id, 'Postulacion Rechazada', `Tu postulacion ha sido rechazada. ${observations || ''}`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
