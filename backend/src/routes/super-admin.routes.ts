import { Router } from 'express';
import { 
  getSystemOverview, getAllHomes, getAllUsers, getSystemSettings, 
  updateSystemSetting, toggleUserStatus, resetUserPassword, 
  deleteUser, createHome, backupDatabase 
} from '../controllers/super-admin.controller';
import { authenticateToken, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.use(requireRole(['SUPER_ADMIN']));

router.get('/overview', getSystemOverview);
router.get('/homes', getAllHomes);
router.get('/users', getAllUsers);
router.get('/settings', getSystemSettings);
router.post('/settings/update', updateSystemSetting);

// User Management
router.patch('/users/:userId/status', toggleUserStatus);
router.post('/users/:userId/reset-password', resetUserPassword);
router.delete('/users/:userId', deleteUser);

// Home Management
router.post('/homes', createHome);

// Infrastructure
router.post('/backup', backupDatabase);

export default router;
