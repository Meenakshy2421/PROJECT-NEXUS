import { Response } from 'express';
import { getUserBadges, checkAndAwardBadges } from '../services/badge.service';

export const getBadges = (req: any, res: Response) => {
  try {
    const { id } = req.user;
    
    // Run a check to award any new badges first
    checkAndAwardBadges(id);
    
    const badges = getUserBadges(id);
    const earned = badges.filter(b => b.earned).length;
    const total = badges.length;
    
    res.json({ badges, earned, total, percentage: Math.round((earned / total) * 100) });
  } catch (error) {
    console.error('Badge fetch error:', error);
    res.status(500).json({ error: 'Server error fetching badges' });
  }
};
