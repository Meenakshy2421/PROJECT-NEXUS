import { Router } from 'express';
import { linkTuyaAccount, syncDevices, getTuyaStatus, unlinkTuyaAccount, forceCleanDevices } from '../controllers/tuya.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.post('/link', linkTuyaAccount);
router.post('/sync', syncDevices);
router.post('/force-clean', forceCleanDevices);
router.get('/status', getTuyaStatus);
router.delete('/unlink', unlinkTuyaAccount);

export default router;
