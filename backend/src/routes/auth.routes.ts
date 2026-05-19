import { Router } from 'express';
import { register, login, getMe, resetPassword, forgotPassword, verifyResetToken } from '../controllers/auth.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.get('/verify-reset-token', verifyResetToken);
router.post('/reset-password', resetPassword);
router.get('/me', authenticateToken, getMe);

export default router;
