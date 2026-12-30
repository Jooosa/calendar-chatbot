import { Response } from 'express';
import { CalendarImportService } from '../services/calendarImportService';
import { AuthRequest } from '../middleware/auth';
import { CalendarEvent } from '../types';

const importService = new CalendarImportService();

async function saveAndReply(req: AuthRequest, res: Response, events: CalendarEvent[]) {
  if (!events.length) {
    return res.status(400).json({ error: 'No events found in this calendar' });
  }

  await importService.saveImportedEvents(req.user!.id, events);
  res.json({
    message: `Successfully imported ${events.length} events`,
    count: events.length
  });
}

// shortcut: any http(s) address is fetched, block private network addresses before hosting this for others.
export const importCalendar = async (req: AuthRequest, res: Response) => {
  try {
    const { url } = req.body;

    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
      return res.status(400).json({ error: 'A calendar URL starting with http:// or https:// is required' });
    }

    await saveAndReply(req, res, await importService.importFromICalURL(url));
  } catch (error: any) {
    console.error('Import calendar error:', error.message);
    res.status(500).json({ error: 'Failed to import calendar', details: error.message });
  }
};

export const importICSFile = async (req: AuthRequest, res: Response) => {
  try {
    const { fileContent, format } = req.body;

    if (typeof fileContent !== 'string' || !fileContent.trim()) {
      return res.status(400).json({ error: 'The file is empty' });
    }

    const events = format === 'json'
      ? await importService.importFromJSON(JSON.parse(fileContent))
      : await importService.importFromICalFile(fileContent);

    await saveAndReply(req, res, events);
  } catch (error: any) {
    console.error('Import file error:', error.message);
    res.status(400).json({ error: 'This file could not be read as a calendar' });
  }
};
