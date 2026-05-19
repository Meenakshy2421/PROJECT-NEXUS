import { Router } from 'express';
import { db } from '../config/database';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.get('/', authenticateToken, (req: any, res) => {
  try {
    const userId = req.user.id;
    // Log retrieving last 50 activities
    const activities = db.prepare(`
      SELECT * FROM AuditLog 
      WHERE userId = ? 
      ORDER BY timestamp DESC 
      LIMIT 100
    `).all(userId);
    
    res.json({ success: true, activities });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch activity logs' });
  }
});

export default router;
