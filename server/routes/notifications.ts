import { Router, Request, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Get user notifications
router.get('/', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mark as read
router.put('/:id/read', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Mark all as read
router.put('/read-all', authMiddleware, async (req: any, res: Response) => {
  try {
    await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Unread count
router.get('/unread-count', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE', [req.user.id]);
    res.json({ count: parseInt(rows[0].count) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
