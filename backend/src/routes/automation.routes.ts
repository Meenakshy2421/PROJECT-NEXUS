import { Router } from 'express';
import { getAutomations, createAutomation, updateAutomation, deleteAutomation } from '../controllers/automation.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);
router.get('/', getAutomations);
router.post('/', createAutomation);
router.put('/:id', updateAutomation);
router.delete('/:id', deleteAutomation);

export default router;
