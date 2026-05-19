import { Router } from 'express';
import { getDevices, getDeviceById, updateDevice, controlDevice, getDeviceSummaryStats, getDeviceHistory, getDeviceAnalytics, addDevice, scanLocalNetwork, deleteDevice, startPairing, checkPairingStatus, bindDeviceByQR } from '../controllers/device.controller';
import { syncDevices as syncAllDevices } from '../controllers/tuya.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/', getDevices);
router.post('/sync-all', syncAllDevices);
router.post('/add', addDevice);
router.get('/scan', scanLocalNetwork);
router.get('/stats/summary', getDeviceSummaryStats);
router.get('/:id', getDeviceById);
router.get('/:id/history', getDeviceHistory);
router.get('/:id/analytics', getDeviceAnalytics);
router.patch('/:id', updateDevice);
router.delete('/:id', deleteDevice);
router.post('/pairing/start', startPairing);
router.post('/pairing/qr', bindDeviceByQR);
router.get('/pairing/status/:token', checkPairingStatus);
router.post('/:id/control', controlDevice);

export default router;
