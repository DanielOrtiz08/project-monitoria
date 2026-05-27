import { Router, Request, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Student: Get active plazas (RF-08)
router.get('/active', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT mp.*, u.name as docente_name, mr.justification,
        (SELECT COUNT(*) FROM applications WHERE plaza_id = mp.id AND status = 'Aceptada') as accepted_count,
        EXISTS (SELECT 1 FROM monitor_assignments ma WHERE ma.student_id = $1 AND ma.status = 'Activo') as already_monitor
       FROM monitoria_plazas mp
       JOIN users u ON mp.docente_id = u.id
       JOIN monitoria_requests mr ON mp.request_id = mr.id
       WHERE mp.status = 'Abierta' AND mp.close_date >= CURRENT_DATE
       ORDER BY mp.open_date DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get all plazas (admin)
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT mp.*, u.name as docente_name FROM monitoria_plazas mp JOIN users u ON mp.docente_id = u.id ORDER BY mp.created_at DESC`
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get plazas for docente
router.get('/mine', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT mp.* FROM monitoria_plazas mp WHERE mp.docente_id = $1 ORDER BY mp.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single plaza
router.get('/:id', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT mp.*, u.name as docente_name, u.email as docente_email FROM monitoria_plazas mp JOIN users u ON mp.docente_id = u.id WHERE mp.id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Close a plaza
router.put('/:id/close', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query('UPDATE monitoria_plazas SET status = $1 WHERE id = $2 RETURNING *', ['Cerrada', req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'CERRAR_PLAZA', 'monitoria_plazas', req.params.id, `Plaza ${req.params.id} cerrada`]);
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
