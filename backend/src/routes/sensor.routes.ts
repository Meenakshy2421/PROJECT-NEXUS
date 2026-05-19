
import { Router } from 'express';
import { getSensorHistory, getSensorStatistics, getDashboardSummary, getSensorSettings, updateSensorSettings } from '../controllers/sensor.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/summary', getDashboardSummary);
router.get('/:deviceId/history', getSensorHistory);
router.get('/:deviceId/statistics', getSensorStatistics);
router.get('/:deviceId/settings', getSensorSettings);
router.post('/:deviceId/settings', updateSensorSettings);

export default router;
