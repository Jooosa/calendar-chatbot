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
