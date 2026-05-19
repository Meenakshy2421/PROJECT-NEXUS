import { Router } from 'express';
import { getRooms, createRoom, updateRoom, deleteRoom, getDevicesInRoom } from '../controllers/room.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.get('/', getRooms);
router.post('/', createRoom);
router.put('/:id', updateRoom);
router.delete('/:id', deleteRoom);
router.get('/:id/devices', getDevicesInRoom);

export default router;
