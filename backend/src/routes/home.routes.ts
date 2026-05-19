import express from 'express';
import { getHomeUsers, generateInviteCode, getInviteCode, updateUserPermissions, createGuestLink, removeUser, getHomeSettings, updateHomeSettings } from '../controllers/home.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = express.Router();

router.use(authenticateToken);

router.get('/users', getHomeUsers);
router.get('/invite-code', getInviteCode);
router.post('/invite-code', generateInviteCode);
router.put('/permissions', updateUserPermissions);
router.post('/guest-link', createGuestLink);
router.get('/settings', getHomeSettings);
router.put('/settings', updateHomeSettings);
router.delete('/users/:userId', removeUser);

export default router;
