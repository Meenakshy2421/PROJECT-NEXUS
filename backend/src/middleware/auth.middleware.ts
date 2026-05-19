import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    
    // Check if user is suspended or deleted in DB
    const user: any = db.prepare('SELECT expiresAt FROM User WHERE id = ?').get(decoded.id);
    if (!user) {
      return res.status(403).json({ error: 'User account no longer exists.' });
    }
    
    if (user.expiresAt && new Date(user.expiresAt) < new Date()) {
      return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
    }

    req.user = decoded;
    next();
  } catch (error: any) {
    console.error(`[AUTH] Token verification FAILED: ${error.message}`);
    res.status(403).json({ error: 'Invalid token.' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
};
