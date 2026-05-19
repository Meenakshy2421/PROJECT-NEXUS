import express from 'express';
import { getBadges } from '../controllers/badge.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = express.Router();

router.use(authenticateToken);
router.get('/', getBadges);

export default router;
