import { Router, Response } from 'express';
import pool from '../db/index.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

// Admin: Get audit log
router.get('/', authMiddleware, roleMiddleware('admin'), async (req: any, res: Response) => {
  try {
    const { entity_type, user_id, limit = 100, offset = 0 } = req.query;
    let query = `SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role FROM audit_log al JOIN users u ON al.user_id = u.id WHERE 1=1`;
    const params: any[] = [];

    if (entity_type) {
      params.push(entity_type);
      query += ` AND al.entity_type = $${params.length}`;
    }
    if (user_id) {
      params.push(user_id);
      query += ` AND al.user_id = $${params.length}`;
    }

    query += ` ORDER BY al.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
