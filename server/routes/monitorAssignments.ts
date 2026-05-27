import { Router, Request, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Get assignments for monitor
router.get('/monitor', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT ma.*, u.name as docente_name FROM monitor_assignments ma JOIN users u ON ma.docente_id = u.id WHERE ma.student_id = $1 ORDER BY ma.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get assignments for docente
router.get('/docente', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT ma.*, u.name as monitor_name, u.email as monitor_email, u.student_id as monitor_code FROM monitor_assignments ma JOIN users u ON ma.student_id = u.id WHERE ma.docente_id = $1 ORDER BY ma.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get all assignments (admin)
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT ma.*, mu.name as monitor_name, mu.email as monitor_email, du.name as docente_name FROM monitor_assignments ma JOIN users mu ON ma.student_id = mu.id JOIN users du ON ma.docente_id = du.id ORDER BY ma.created_at DESC`
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Students can see available monitors
router.get('/available', authMiddleware, roleMiddleware('estudiante'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT ma.id, ma.subject, ma.academic_period, u.id as monitor_id, u.name as monitor_name, u.email as monitor_email
       FROM monitor_assignments ma JOIN users u ON ma.student_id = u.id
       WHERE ma.status = 'Activo' ORDER BY ma.subject`
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
