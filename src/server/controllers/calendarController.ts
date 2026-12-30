import { Response } from 'express';
import { CalendarService } from '../services/calendarService';
import { AuthRequest } from '../middleware/auth';

const calendarService = new CalendarService();

export const getEvents = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const events = calendarService.getUserEvents(userId);
    res.json(events);
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Failed to get events' });
  }
};

export const addEvent = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { title, startDate, endDate, type } = req.body;

    if (typeof title !== 'string' || !title.trim() || isNaN(Date.parse(startDate))) {
      return res.status(400).json({ error: 'A title and a valid start time are required' });
    }
    if (endDate && !(Date.parse(endDate) >= Date.parse(startDate))) {
      return res.status(400).json({ error: 'The event must end after it starts' });
    }
    if (!['event', 'task', 'project'].includes(type)) {
      return res.status(400).json({ error: 'The type must be event, task or project' });
    }

    const event = {
      ...req.body,
      id: Date.now().toString() + Math.random(),
      userId
    };
    const newEvent = calendarService.addEvent(event);
    res.status(201).json(newEvent);
  } catch (error) {
    console.error('Add event error:', error);
    res.status(500).json({ error: 'Failed to add event' });
  }
};

export const getEventsForToday = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const events = calendarService.getEventsForToday(userId);
    res.json(events);
  } catch (error) {
    console.error('Get today events error:', error);
    res.status(500).json({ error: 'Failed to get today events' });
  }
};

export const getEventsForWeek = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const events = calendarService.getEventsForWeek(userId);
    res.json(events);
  } catch (error) {
    console.error('Get week events error:', error);
    res.status(500).json({ error: 'Failed to get week events' });
  }
};
