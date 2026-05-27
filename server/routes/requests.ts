import { Router, Request, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Docente: Create a monitoria request (RF-01)
router.post('/', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { subject, academic_period, slots, justification, requirements, min_gpa, requires_passed_subject } = req.body;
    if (!subject || !academic_period || !slots || !justification) {
      return res.status(400).json({ error: 'Subject, academic period, slots, and justification are required' });
    }
    const { rows } = await pool.query(
      `INSERT INTO monitoria_requests (docente_id, subject, academic_period, slots, justification, requirements, min_gpa, requires_passed_subject)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [req.user.id, subject, academic_period, slots, justification, requirements || '', min_gpa || 3.50, requires_passed_subject !== undefined ? requires_passed_subject : true]
    );
    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'CREAR_SOLICITUD', 'monitoria_requests', rows[0].id, `Solicitud creada para ${subject}`]);
    res.status(201).json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Update their own request (RF-02)
router.put('/:id', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT * FROM monitoria_requests WHERE id = $1 AND docente_id = $2', [id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Request not found' });
    if (existing[0].status !== 'Pendiente') return res.status(400).json({ error: 'Cannot modify a request that has already been evaluated' });

    const { subject, academic_period, slots, justification, requirements, min_gpa, requires_passed_subject } = req.body;
    const { rows } = await pool.query(
      `UPDATE monitoria_requests SET subject = COALESCE($1, subject), academic_period = COALESCE($2, academic_period),
       slots = COALESCE($3, slots), justification = COALESCE($4, justification), requirements = COALESCE($5, requirements),
       min_gpa = COALESCE($6, min_gpa), requires_passed_subject = COALESCE($7, requires_passed_subject), updated_at = NOW()
       WHERE id = $8 RETURNING *`,
      [subject, academic_period, slots, justification, requirements, min_gpa, requires_passed_subject, id]
    );
    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'MODIFICAR_SOLICITUD', 'monitoria_requests', id, `Solicitud ${id} modificada`]);
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Get their own requests (RF-03)
router.get('/mine', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query('SELECT * FROM monitoria_requests WHERE docente_id = $1 ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Get all requests (RF-04)
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { status } = req.query;
    let query = `SELECT mr.*, u.name as docente_name, u.email as docente_email FROM monitoria_requests mr JOIN users u ON mr.docente_id = u.id`;
    const params: any[] = [];
    if (status) {
      query += ' WHERE mr.status = $1';
      params.push(status);
    }
    query += ' ORDER BY mr.created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Approve request (RF-05)
router.put('/:id/approve', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { observations } = req.body;
    const { rows: existing } = await pool.query('SELECT * FROM monitoria_requests WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Request not found' });
    if (existing[0].status !== 'Pendiente') return res.status(400).json({ error: 'Request has already been evaluated' });

    const { rows } = await pool.query(
      `UPDATE monitoria_requests SET status = 'Aprobada', observations = COALESCE($1, ''), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [observations, id]
    );

    // RF-07: Auto-publish the plaza
    const req2 = rows[0];
    await pool.query(
      `INSERT INTO monitoria_plazas (request_id, subject, academic_period, docente_id, requirements, min_gpa, requires_passed_subject, slots, status, open_date, close_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Abierta', CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days') RETURNING *`,
      [req2.id, req2.subject, req2.academic_period, req2.docente_id, req2.requirements, req2.min_gpa, req2.requires_passed_subject, req2.slots]
    );

    // Notify docente
    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [req2.docente_id, 'Solicitud Aprobada', `Tu solicitud de plaza para ${req2.subject} ha sido aprobada por administracion.`]);

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'APROBAR_SOLICITUD', 'monitoria_requests', id, `Solicitud ${id} aprobada`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Reject request (RF-06)
router.put('/:id/reject', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    if (!rejection_reason) return res.status(400).json({ error: 'Rejection reason is required' });

    const { rows: existing } = await pool.query('SELECT * FROM monitoria_requests WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Request not found' });
    if (existing[0].status !== 'Pendiente') return res.status(400).json({ error: 'Request has already been evaluated' });

    const { rows } = await pool.query(
      `UPDATE monitoria_requests SET status = 'Rechazada', rejection_reason = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [rejection_reason, id]
    );

    // Notify docente
    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [rows[0].docente_id, 'Solicitud Rechazada', `Tu solicitud de plaza para ${rows[0].subject} ha sido rechazada. Motivo: ${rejection_reason}`]);

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'RECHAZAR_SOLICITUD', 'monitoria_requests', id, `Solicitud ${id} rechazada: ${rejection_reason}`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single request
router.get('/:id', authMiddleware, async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT mr.*, u.name as docente_name, u.email as docente_email FROM monitoria_requests mr JOIN users u ON mr.docente_id = u.id WHERE mr.id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    // Admin or the docente who owns it can see it
    if (req.user.role !== 'admin' && (req.user.role !== 'docente' || rows[0].docente_id !== req.user.id)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
