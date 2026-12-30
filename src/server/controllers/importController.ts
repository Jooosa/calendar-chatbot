import { Response } from 'express';
import { CalendarService } from '../services/calendarService';
import { AuthRequest } from '../middleware/auth';
import ical from 'node-ical';
import { CalendarEvent } from '../types';

const calendarService = new CalendarService();

export const importCalendar = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'Calendar URL is required' });
    }

    console.log(`Importing calendar from ${url} for user ${userId}`);
    
    const events = await ical.async.fromURL(url);
    const calendarEvents: CalendarEvent[] = [];

    for (const event of Object.values(events)) {
      if (event.type === 'VEVENT') {
        calendarEvents.push({
          id: event.uid || Date.now().toString() + Math.random(),
          title: event.summary || 'Untitled Event',
          description: event.description || '',
          startDate: event.start?.toISOString() || new Date().toISOString(),
          endDate: event.end?.toISOString(),
          type: 'event',
          priority: 'medium',
          status: 'pending',
          userId
        });
      }
    }

    calendarService.importCalendar(calendarEvents, userId);
    
    res.json({
      message: `Successfully imported ${calendarEvents.length} events`,
      count: calendarEvents.length
    });
  } catch (error: any) {
    console.error('Import calendar error:', error);
    res.status(500).json({ error: 'Failed to import calendar', details: error.message });
  }
};

export const importICSFile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { icsContent } = req.body;

    if (!icsContent) {
      return res.status(400).json({ error: 'ICS content is required' });
    }

    const events = ical.sync.parseICS(icsContent);
    const calendarEvents: CalendarEvent[] = [];

    for (const event of Object.values(events)) {
      if (event.type === 'VEVENT') {
        calendarEvents.push({
          id: event.uid || Date.now().toString() + Math.random(),
          title: event.summary || 'Untitled Event',
          description: event.description || '',
          startDate: event.start?.toISOString() || new Date().toISOString(),
          endDate: event.end?.toISOString(),
          type: 'event',
          priority: 'medium',
          status: 'pending',
          userId
        });
      }
    }

    calendarService.importCalendar(calendarEvents, userId);
    
    res.json({
      message: `Successfully imported ${calendarEvents.length} events`,
      count: calendarEvents.length
    });
  } catch (error: any) {
    console.error('Import ICS error:', error);
    res.status(500).json({ error: 'Failed to import ICS file', details: error.message });
  }
};
