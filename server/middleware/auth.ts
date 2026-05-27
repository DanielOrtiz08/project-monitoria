import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'monitorias_secret_key_2025';

export interface AuthUser {
  id: number;
  email: string;
  role: string;
  roles?: string[];
  name: string;
}

export function generateToken(user: AuthUser): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role, roles: user.roles, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyToken(token: string): AuthUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthUser;
  } catch {
    return null;
  }
}

export function authMiddleware(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.slice(7);
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  req.user = user;
  next();
}

export function roleMiddleware(...roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}
