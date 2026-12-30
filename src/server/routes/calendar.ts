import { Router } from 'express';
import { getEvents, addEvent, getEventsForToday, getEventsForWeek } from '../controllers/calendarController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/events', getEvents);
router.post('/events', addEvent);
router.get('/events/today', getEventsForToday);
router.get('/events/week', getEventsForWeek);

export default router;