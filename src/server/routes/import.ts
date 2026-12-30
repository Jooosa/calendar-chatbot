import { Router } from 'express';
import { importCalendar, importICSFile } from '../controllers/importController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.post('/url', importCalendar);
router.post('/file', importICSFile);

export default router;
