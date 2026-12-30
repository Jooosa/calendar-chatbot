import ical from 'node-ical';
import axios from 'axios';
import { CalendarEvent } from '../types';
import { CalendarService } from './calendarService';

// A field with parameters, such as SUMMARY;LANGUAGE=en:Lunch, arrives as { params, val }.
const text = (field: any): string => String(field?.val ?? field ?? '');

export class CalendarImportService {
  private calendarService: CalendarService;

  constructor() {
    this.calendarService = new CalendarService();
  }

  // Import from iCal/ICS URL (Google Calendar, Outlook, Sisu, etc.)
  async importFromICalURL(url: string): Promise<CalendarEvent[]> {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Calendar-Chatbot/1.0',
          'Accept': 'text/calendar, application/ics, */*'
        },
        timeout: 30000, // 30 second timeout
        maxContentLength: 10 * 1024 * 1024 // same 10 MB limit as for uploaded files
      });

      const events = await ical.async.parseICS(response.data);
      return this.convertICalEvents(events);
    } catch (error: any) {
      console.error('Error importing iCal from URL:', error.message);
      throw new Error(`Failed to import calendar from URL: ${error.message}`);
    }
  }

  // Import from iCal/ICS file content
  async importFromICalFile(fileContent: string): Promise<CalendarEvent[]> {
    try {
      const events = await ical.async.parseICS(fileContent);
      return this.convertICalEvents(events);
    } catch (error) {
      console.error('Error parsing iCal file:', error);
      throw new Error('Failed to parse calendar file');
    }
  }

  // Convert iCal events to our CalendarEvent format
  private convertICalEvents(icalEvents: any): CalendarEvent[] {
    const events: CalendarEvent[] = [];

    for (const key in icalEvents) {
      const event = icalEvents[key];
      
      if (event.type === 'VEVENT') {
        const calendarEvent: any = {
          id: event.uid || Date.now().toString() + Math.random(),
          title: text(event.summary) || 'Untitled Event',
          description: text(event.description),
          startDate: event.start ? new Date(event.start).toISOString() : new Date().toISOString(),
          endDate: event.end ? new Date(event.end).toISOString() : new Date().toISOString(),
          type: this.determineEventType(event),
          priority: this.determinePriority(event.priority),
          status: this.determineStatus(event.status)
        };

        if (event.due) {
          calendarEvent.dueDate = new Date(event.due).toISOString();
        }

        // Add location if available (useful for university courses)
        if (event.location) {
          calendarEvent.description += (calendarEvent.description ? '\n\n' : '') + 
            `📍 Location: ${text(event.location)}`;
        }

        events.push(calendarEvent);
      }
    }

    return events;
  }

  private determineEventType(event: any): 'event' | 'task' | 'project' {
    if (event.type === 'VTODO') return 'task';
    
    const summary = text(event.summary).toLowerCase();
    const description = text(event.description).toLowerCase();
    
    // Check for course/lecture keywords (common in university calendars)
    if (summary.includes('lecture') || summary.includes('course') || 
        summary.includes('luento') || summary.includes('kurssi')) {
      return 'event';
    }
    
    if (summary.includes('project') || summary.includes('projekti') || 
        summary.includes('sprint')) {
      return 'project';
    }
    
    if (summary.includes('task') || summary.includes('todo') || 
        summary.includes('tehtävä') || summary.includes('deadline')) {
      return 'task';
    }
    
    return 'event';
  }

  private determinePriority(priority?: number): 'low' | 'medium' | 'high' {
    if (!priority) return 'medium';
    if (priority <= 3) return 'high';
    if (priority <= 6) return 'medium';
    return 'low';
  }

  private determineStatus(status?: string): 'pending' | 'in-progress' | 'completed' {
    if (!status) return 'pending';
    const statusLower = status.toLowerCase();
    if (statusLower === 'completed' || statusLower === 'done' || 
        statusLower === 'valmis') return 'completed';
    if (statusLower === 'in-process' || statusLower === 'in-progress' || 
        statusLower === 'kesken') return 'in-progress';
    return 'pending';
  }

  // Save imported events
  async saveImportedEvents(userId: string, events: CalendarEvent[]): Promise<void> {
    this.calendarService.importCalendar(events, userId);
  }

  // Import from JSON (for custom formats)
  async importFromJSON(jsonData: any): Promise<CalendarEvent[]> {
    try {
      const events = Array.isArray(jsonData) ? jsonData : jsonData.events || [];
      const calendarEvents: CalendarEvent[] = events.map((event: any) => ({
        id: event.id || Date.now().toString() + Math.random(),
        title: String(event.title || event.summary || 'Untitled'),
        description: event.description || '',
        startDate: new Date(event.startDate || event.start).toISOString(),
        endDate: new Date(event.endDate || event.end || event.startDate || event.start).toISOString(),
        type: event.type || 'event',
        priority: event.priority || 'medium',
        status: event.status || 'pending',
        dueDate: event.dueDate || event.due,
        userId: ''
      }));

      return calendarEvents;
    } catch (error) {
      console.error('Error importing JSON:', error);
      throw new Error('Failed to import JSON data');
    }
  }
}
