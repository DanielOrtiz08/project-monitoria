import { Router, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Admin: List all users
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { role } = req.query;
    let query = 'SELECT id, name, email, role, student_id, gpa, phone, bio, created_at FROM users';
    const params: any[] = [];
    if (role) { query += ' WHERE role = $1'; params.push(role); }
    query += ' ORDER BY name';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Get dashboard stats
router.get('/stats', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const [users, requests, plazas, applications, sessions, monitors] = await Promise.all([
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE role = $1) as docentes, COUNT(*) FILTER (WHERE role = $2) as estudiantes, COUNT(*) FILTER (WHERE role = $3) as monitores FROM users', ['docente', 'estudiante', 'monitor']),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as pendientes, COUNT(*) FILTER (WHERE status = $2) as aprobadas, COUNT(*) FILTER (WHERE status = $3) as rechazadas FROM monitoria_requests', ['Pendiente', 'Aprobada', 'Rechazada']),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as abiertas FROM monitoria_plazas', ['Abierta']),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as en_evaluacion, COUNT(*) FILTER (WHERE status = $2) as aceptadas, COUNT(*) FILTER (WHERE status = $3) as rechazadas FROM applications', ['En Evaluacion', 'Aceptada', 'Rechazada']),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as pendientes, COUNT(*) FILTER (WHERE status = $2) as aceptadas, COUNT(*) FILTER (WHERE status = $3) as realizadas FROM sessions', ['Pendiente', 'Aceptada', 'Realizada']),
      pool.query('SELECT COUNT(*) as total FROM monitor_assignments WHERE status = $1', ['Activo']),
    ]);
    res.json({
      users: users.rows[0],
      requests: requests.rows[0],
      plazas: plazas.rows[0],
      applications: applications.rows[0],
      sessions: sessions.rows[0],
      monitors: monitors.rows[0],
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Docente: Get their dashboard stats
router.get('/docente-stats', authMiddleware, roleMiddleware('docente'), async (req: any, res: Response) => {
  try {
    const [requests, plazas, monitors, sessions, applicants] = await Promise.all([
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as pendientes, COUNT(*) FILTER (WHERE status = $2) as aprobadas, COUNT(*) FILTER (WHERE status = $3) as rechazadas FROM monitoria_requests WHERE docente_id = $4', ['Pendiente', 'Aprobada', 'Rechazada', req.user.id]),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as abiertas FROM monitoria_plazas WHERE docente_id = $2', ['Abierta', req.user.id]),
      pool.query('SELECT COUNT(*) as total FROM monitor_assignments WHERE docente_id = $1 AND status = $2', [req.user.id, 'Activo']),
      pool.query(`SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE s.status = $1) as pendientes, COUNT(*) FILTER (WHERE s.status = $2) as aceptadas, COUNT(*) FILTER (WHERE s.status = $3) as realizadas, AVG(s.rating) FILTER (WHERE s.rating IS NOT NULL) as avg_rating FROM sessions s JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE ma.docente_id = $4`, ['Pendiente', 'Aceptada', 'Realizada', req.user.id]),
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE a.status = $1) as en_evaluacion, COUNT(*) FILTER (WHERE a.status = $2) as aceptadas FROM applications a JOIN monitoria_plazas mp ON a.plaza_id = mp.id WHERE mp.docente_id = $3', ['En Evaluacion', 'Aceptada', req.user.id]),
    ]);
    // Sessions by subject
    const { rows: bySubject } = await pool.query(
      `SELECT ma.subject, COUNT(*) as total, COUNT(*) FILTER (WHERE s.status = 'Realizada') as realizadas, AVG(s.rating) FILTER (WHERE s.rating IS NOT NULL) as avg_rating FROM sessions s JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE ma.docente_id = $1 GROUP BY ma.subject`,
      [req.user.id]
    );
    res.json({ requests: requests.rows[0], plazas: plazas.rows[0], monitors: monitors.rows[0], sessions: sessions.rows[0], applicants: applicants.rows[0], bySubject });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Monitor: Get their dashboard stats
router.get('/monitor-stats', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const [sessions, ratings, attendance] = await Promise.all([
      pool.query('SELECT COUNT(*) as total, COUNT(*) FILTER (WHERE status = $1) as pendientes, COUNT(*) FILTER (WHERE status = $2) as aceptadas, COUNT(*) FILTER (WHERE status = $3) as realizadas, COUNT(*) FILTER (WHERE status = $4) as canceladas FROM sessions WHERE monitor_id = $5', ['Pendiente', 'Aceptada', 'Realizada', 'Cancelada', req.user.id]),
      pool.query('SELECT AVG(rating) as avg_rating, COUNT(rating) as total_ratings, COUNT(*) FILTER (WHERE rating = 5) as five_stars, COUNT(*) FILTER (WHERE rating = 4) as four_stars, COUNT(*) FILTER (WHERE rating = 3) as three_stars, COUNT(*) FILTER (WHERE rating = 2) as two_stars, COUNT(*) FILTER (WHERE rating = 1) as one_star FROM sessions WHERE monitor_id = $1 AND rating IS NOT NULL', [req.user.id]),
      pool.query('SELECT COUNT(*) FILTER (WHERE student_attended = TRUE) as attended, COUNT(*) FILTER (WHERE student_attended = FALSE) as not_attended FROM sessions WHERE monitor_id = $1 AND status = $2', [req.user.id, 'Realizada']),
    ]);
    // Sessions by subject
    const { rows: bySubject } = await pool.query(
      `SELECT ma.subject, COUNT(*) as total, AVG(s.rating) FILTER (WHERE s.rating IS NOT NULL) as avg_rating FROM sessions s JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.monitor_id = $1 GROUP BY ma.subject`,
      [req.user.id]
    );
    // Recent ratings
    const { rows: recentRatings } = await pool.query(
      `SELECT s.rating, s.rating_comment, s.topic, s.proposed_date, u.name as student_name FROM sessions s JOIN users u ON s.student_id = u.id WHERE s.monitor_id = $1 AND s.rating IS NOT NULL ORDER BY s.proposed_date DESC LIMIT 5`,
      [req.user.id]
    );
    res.json({ sessions: sessions.rows[0], ratings: ratings.rows[0], attendance: attendance.rows[0], bySubject, recentRatings });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
