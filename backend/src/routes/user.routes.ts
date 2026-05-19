import { Router } from 'express';
import { getProfile, updateProfile, getAllUsers, updateUserRole, deleteUser } from '../controllers/user.controller';
import { authenticateToken, requireRole } from '../middleware/auth.middleware';

const router = Router();

// User routes
router.use(authenticateToken);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

// Admin routes
router.use(requireRole(['admin']));
router.get('/', getAllUsers);
router.put('/:id/role', updateUserRole);
router.delete('/:id', deleteUser);

export default router;
