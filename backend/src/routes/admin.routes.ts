import { Router } from 'express';
import { 
  getStatsSummary, getGrowthStats, getSystemHealth,
  listHomes, createHome, updateHome, deleteHome,
  listUsers, updateUser, suspendUser, deleteUser, impersonateUser,
  getSettings, updateSettings, testEmail, backupDatabase,
  listLogs, exportLogs, getAchievements
} from '../controllers/admin.controller';
import { authenticateToken, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.use(requireRole(['SUPER_ADMIN']));

// Dashboard stats
router.get('/stats/summary', getStatsSummary);
router.get('/stats/growth', getGrowthStats);
router.get('/stats/health', getSystemHealth);

// Homes management
router.get('/homes', listHomes);
router.post('/homes', createHome);
router.put('/homes/:id', updateHome);
router.delete('/homes/:id', deleteHome);

// Users management
router.get('/users', listUsers);
router.put('/users/:id', updateUser);
router.patch('/users/:id/suspend', suspendUser);
router.post('/users/:id/impersonate', impersonateUser);
router.delete('/users/:id', deleteUser);

// System settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);
router.post('/settings/test-email', testEmail);
router.post('/backup', backupDatabase);

// Logs
router.get('/logs', listLogs);
router.get('/logs/export', exportLogs);

// Achievements
router.get('/achievements', getAchievements);

export default router;
