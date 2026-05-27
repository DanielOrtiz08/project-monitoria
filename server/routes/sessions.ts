import { Router, Request, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Student: Request a session (RF-16)
router.post('/', authMiddleware, roleMiddleware('estudiante'), async (req: any, res: Response) => {
  try {
    const { monitor_id, assignment_id, topic, proposed_date, proposed_time, modality, location } = req.body;
    if (!monitor_id || !assignment_id || !topic || !proposed_date) {
      return res.status(400).json({ error: 'Monitor, assignment, topic, and proposed date are required' });
    }

    const { rows: assignRows } = await pool.query('SELECT * FROM monitor_assignments WHERE id = $1 AND status = $2', [assignment_id, 'Activo']);
    if (assignRows.length === 0) return res.status(400).json({ error: 'Invalid or inactive assignment' });

    const { rows: conflicts } = await pool.query(
      `SELECT * FROM sessions WHERE monitor_id = $1 AND proposed_date = $2 AND proposed_time = $3 AND status NOT IN ('Cancelada', 'Rechazada')`,
      [monitor_id, proposed_date, proposed_time || '10:00']
    );
    if (conflicts.length > 0) return res.status(400).json({ error: 'Monitor is not available at the requested time' });

    const { rows } = await pool.query(
      `INSERT INTO sessions (monitor_id, student_id, assignment_id, topic, proposed_date, proposed_time, modality, location, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pendiente') RETURNING *`,
      [monitor_id, req.user.id, assignment_id, topic, proposed_date, proposed_time || '10:00', modality || 'Presencial', location || '']
    );

    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [monitor_id, 'Nueva sesion solicitada', `${req.user.name} ha solicitado una sesion sobre "${topic}" para el ${proposed_date}.`]);

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'SOLICITAR_SESION', 'sessions', rows[0].id, `Sesion solicitada: ${topic}`]);

    res.status(201).json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Student: Rate and mark attendance for a completed session
router.put('/:id/rate', authMiddleware, roleMiddleware('estudiante'), async (req: any, res: Response) => {
  try {
    const { rating, rating_comment, student_attended } = req.body;
    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const { rows: existing } = await pool.query('SELECT * FROM sessions WHERE id = $1 AND student_id = $2', [req.params.id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Session not found' });
    if (existing[0].status !== 'Realizada') return res.status(400).json({ error: 'Session must be completed to rate' });
    if (existing[0].rating !== null && rating !== undefined) return res.status(400).json({ error: 'Session already rated' });

    const updates: string[] = [];
    const params: any[] = [];
    let idx = 1;

    if (rating !== undefined) { updates.push(`rating = $${idx++}`); params.push(rating); }
    if (rating_comment !== undefined) { updates.push(`rating_comment = $${idx++}`); params.push(rating_comment); }
    if (student_attended !== undefined) { updates.push(`student_attended = $${idx++}`); params.push(student_attended); }

    if (updates.length === 0) return res.status(400).json({ error: 'No data provided' });

    updates.push('updated_at = NOW()');
    params.push(req.params.id);

    const { rows } = await pool.query(
      `UPDATE sessions SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );

    if (rating !== undefined) {
      await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
        [existing[0].monitor_id, 'Nueva calificacion', `${req.user.name} califico tu sesion sobre "${existing[0].topic}" con ${rating} estrella(s).`]);
      await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
        [req.user.id, 'CALIFICAR_SESION', 'sessions', req.params.id, `Sesion calificada con ${rating} estrellas`]);
    }

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Monitor: Get their sessions
router.get('/monitor', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const { status } = req.query;
    let query = `SELECT s.*, u.name as student_name, u.email as student_email, ma.subject
      FROM sessions s JOIN users u ON s.student_id = u.id
      JOIN monitor_assignments ma ON s.assignment_id = ma.id
      WHERE s.monitor_id = $1`;
    const params: any[] = [req.user.id];
    if (status) { query += ' AND s.status = $2'; params.push(status); }
    query += ' ORDER BY s.proposed_date DESC, s.proposed_time DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Student: Get their sessions
router.get('/student', authMiddleware, roleMiddleware('estudiante'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, u.name as monitor_name, u.email as monitor_email, ma.subject
       FROM sessions s JOIN users u ON s.monitor_id = u.id
       JOIN monitor_assignments ma ON s.assignment_id = ma.id
       WHERE s.student_id = $1 ORDER BY s.proposed_date DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get all sessions (admin)
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, su.name as student_name, mu.name as monitor_name, ma.subject
       FROM sessions s
       JOIN users su ON s.student_id = su.id
       JOIN users mu ON s.monitor_id = mu.id
       JOIN monitor_assignments ma ON s.assignment_id = ma.id
       ORDER BY s.proposed_date DESC`
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// RF-19: Get scheduled sessions
router.get('/scheduled', authMiddleware, async (req: any, res: Response) => {
  try {
    let query, params: any[] = [];
    if (req.user.role === 'monitor') {
      query = `SELECT s.*, u.name as student_name, ma.subject FROM sessions s JOIN users u ON s.student_id = u.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.monitor_id = $1 AND s.status IN ('Aceptada', 'Pendiente') ORDER BY s.proposed_date, s.proposed_time`;
      params = [req.user.id];
    } else if (req.user.role === 'estudiante') {
      query = `SELECT s.*, u.name as monitor_name, ma.subject FROM sessions s JOIN users u ON s.monitor_id = u.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.student_id = $1 AND s.status IN ('Aceptada', 'Pendiente') ORDER BY s.proposed_date, s.proposed_time`;
      params = [req.user.id];
    } else {
      query = `SELECT s.*, su.name as student_name, mu.name as monitor_name, ma.subject FROM sessions s JOIN users su ON s.student_id = su.id JOIN users mu ON s.monitor_id = mu.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.status IN ('Aceptada', 'Pendiente') ORDER BY s.proposed_date, s.proposed_time`;
    }
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Monitor: Accept a session (RF-18)
router.put('/:id/accept', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const { rows: existing } = await pool.query('SELECT * FROM sessions WHERE id = $1 AND monitor_id = $2', [req.params.id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Session not found' });
    if (existing[0].status !== 'Pendiente') return res.status(400).json({ error: 'Session is not pending' });

    const { rows } = await pool.query(`UPDATE sessions SET status = 'Aceptada', updated_at = NOW() WHERE id = $1 RETURNING *`, [req.params.id]);

    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [existing[0].student_id, 'Sesion Aceptada', `Tu sesion de monitoria sobre "${existing[0].topic}" ha sido aceptada.`]);

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'ACEPTAR_SESION', 'sessions', req.params.id, `Sesion ${req.params.id} aceptada`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Monitor: Reject a session (RF-18)
router.put('/:id/reject', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const { rejection_reason } = req.body;
    const { rows: existing } = await pool.query('SELECT * FROM sessions WHERE id = $1 AND monitor_id = $2', [req.params.id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Session not found' });
    if (existing[0].status !== 'Pendiente') return res.status(400).json({ error: 'Session is not pending' });

    const { rows } = await pool.query(
      `UPDATE sessions SET status = 'Rechazada', rejection_reason = COALESCE($1, ''), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [rejection_reason, req.params.id]
    );

    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [existing[0].student_id, 'Sesion Rechazada', `Tu sesion de monitoria ha sido rechazada. Motivo: ${rejection_reason || 'No especificado'}`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Cancel a session (RF-20)
router.put('/:id/cancel', authMiddleware, async (req: any, res: Response) => {
  try {
    const { cancellation_reason } = req.body;
    const { rows: existing } = await pool.query('SELECT * FROM sessions WHERE id = $1', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Session not found' });

    const session = existing[0];
    if (req.user.role !== 'admin' && session.monitor_id !== req.user.id && session.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (!['Pendiente', 'Aceptada'].includes(session.status)) {
      return res.status(400).json({ error: 'Cannot cancel this session' });
    }

    const { rows } = await pool.query(
      `UPDATE sessions SET status = 'Cancelada', cancellation_reason = COALESCE($1, ''), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [cancellation_reason, req.params.id]
    );

    const otherId = req.user.id === session.monitor_id ? session.student_id : session.monitor_id;
    await pool.query('INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [otherId, 'Sesion Cancelada', `La sesion de monitoria sobre "${session.topic}" ha sido cancelada. Motivo: ${cancellation_reason || 'No especificado'}`]);

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'CANCELAR_SESION', 'sessions', req.params.id, `Sesion cancelada`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mark session as completed (RF-21)
router.put('/:id/complete', authMiddleware, roleMiddleware('monitor'), async (req: any, res: Response) => {
  try {
    const { notes } = req.body;
    const { rows: existing } = await pool.query('SELECT * FROM sessions WHERE id = $1 AND monitor_id = $2', [req.params.id, req.user.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Session not found' });
    if (existing[0].status !== 'Aceptada') return res.status(400).json({ error: 'Session must be accepted first' });

    const { rows } = await pool.query(
      `UPDATE sessions SET status = 'Realizada', notes = COALESCE($1, ''), updated_at = NOW() WHERE id = $2 RETURNING *`,
      [notes, req.params.id]
    );

    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'COMPLETAR_SESION', 'sessions', req.params.id, `Sesion completada`]);

    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get session history (RF-22)
router.get('/history', authMiddleware, async (req: any, res: Response) => {
  try {
    const { period } = req.query;
    let query, params: any[] = [];

    if (req.user.role === 'monitor') {
      query = `SELECT s.*, u.name as student_name, ma.subject FROM sessions s JOIN users u ON s.student_id = u.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.monitor_id = $1 AND s.status = 'Realizada'`;
      params = [req.user.id];
    } else if (req.user.role === 'estudiante') {
      query = `SELECT s.*, u.name as monitor_name, ma.subject FROM sessions s JOIN users u ON s.monitor_id = u.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.student_id = $1 AND s.status = 'Realizada'`;
      params = [req.user.id];
    } else {
      query = `SELECT s.*, su.name as student_name, mu.name as monitor_name, ma.subject FROM sessions s JOIN users su ON s.student_id = su.id JOIN users mu ON s.monitor_id = mu.id JOIN monitor_assignments ma ON s.assignment_id = ma.id WHERE s.status = 'Realizada'`;
    }

    if (period) {
      query += ` AND ma.academic_period = $${params.length + 1}`;
      params.push(period);
    }
    query += ' ORDER BY s.proposed_date DESC';

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
