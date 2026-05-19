import { Router } from 'express';
import { getScenes, createScene, updateScene, deleteScene, activateScene } from '../controllers/scene.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.get('/', getScenes);
router.post('/', createScene);
router.put('/:id', updateScene);
router.delete('/:id', deleteScene);
router.post('/:id/activate', activateScene);

export default router;
