import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/index.js';
import { generateToken, authMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const { rows } = await pool.query('SELECT id, name, email, password_hash, role, roles, student_id, gpa, phone FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const availableRoles = user.roles?.length ? user.roles : [user.role];
    const activeRole = availableRoles.includes(user.role) ? user.role : availableRoles[0];
    const token = generateToken({ id: user.id, email: user.email, role: activeRole, roles: availableRoles, name: user.name });

    // Log the login
    await pool.query('INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)', [user.id, 'LOGIN', 'users', user.id, `User ${user.email} logged in`]);

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: activeRole, roles: availableRoles, student_id: user.student_id, gpa: user.gpa, phone: user.phone }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authMiddleware, async (req: any, res: Response) => {
  try {
    const { rows } = await pool.query('SELECT id, name, email, role, roles, student_id, gpa, phone, bio FROM users WHERE id = $1', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const user = rows[0];
    const availableRoles = user.roles?.length ? user.roles : [user.role];
    const activeRole = availableRoles.includes(req.user.role) ? req.user.role : (availableRoles.includes(user.role) ? user.role : availableRoles[0]);
    res.json({ ...user, role: activeRole, roles: availableRoles });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/me', authMiddleware, async (req: any, res: Response) => {
  try {
    const { name, phone, bio } = req.body;
    const { rows } = await pool.query('UPDATE users SET name = COALESCE($1, name), phone = COALESCE($2, phone), bio = COALESCE($3, bio) WHERE id = $4 RETURNING id, name, email, role, roles, student_id, gpa, phone, bio', [name, phone, bio, req.user.id]);
    const user = rows[0];
    const availableRoles = user.roles?.length ? user.roles : [user.role];
    res.json({ ...user, role: req.user.role, roles: availableRoles });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/switch-role', authMiddleware, async (req: any, res: Response) => {
  try {
    const { role } = req.body;
    const { rows } = await pool.query('SELECT id, name, email, role, roles, student_id, gpa, phone FROM users WHERE id = $1', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

    const user = rows[0];
    const availableRoles = user.roles?.length ? user.roles : [user.role];
    if (!availableRoles.includes(role)) return res.status(403).json({ error: 'Role is not available for this user' });

    const token = generateToken({ id: user.id, email: user.email, role, roles: availableRoles, name: user.name });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role, roles: availableRoles, student_id: user.student_id, gpa: user.gpa, phone: user.phone }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
