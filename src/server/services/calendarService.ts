import fs from 'fs';
import path from 'path';
import { CalendarEvent } from '../types';
import { DATA_DIR } from '../dataDir';

// Tasks are listed by due date, so a task without one is due when it ends.
const withDueDate = (event: CalendarEvent): CalendarEvent =>
  event.type === 'task' && !event.dueDate
    ? { ...event, dueDate: event.endDate || event.startDate }
    : event;

export class CalendarService {
  private calendarPath: string;

  constructor() {
    this.calendarPath = path.join(DATA_DIR, 'calendars.json');
    this.initializeCalendar();
  }

  private initializeCalendar(): void {
    if (!fs.existsSync(this.calendarPath)) {
      fs.mkdirSync(path.dirname(this.calendarPath), { recursive: true });
      this.saveEvents([]);
    }
  }

  // shortcut: the whole file is read and written each time, use a database when there are many users.
  private getAllEvents(): CalendarEvent[] {
    const data = fs.readFileSync(this.calendarPath, 'utf-8');
    return JSON.parse(data).events;
  }

  private saveEvents(events: CalendarEvent[]): void {
    fs.writeFileSync(this.calendarPath, JSON.stringify({ events }, null, 2));
  }

  getUserEvents(userId: string): CalendarEvent[] {
    return this.getAllEvents().filter(event => event.userId === userId);
  }

  addEvent(event: CalendarEvent): CalendarEvent {
    const events = this.getAllEvents();
    const newEvent = withDueDate(event);
    events.push(newEvent);
    this.saveEvents(events);
    return newEvent;
  }

  // From startDate up to, but not including, endDate, in time order
  getEventsByDateRange(userId: string, startDate: Date, endDate: Date): CalendarEvent[] {
    return this.getUserEvents(userId).filter(event => {
      const eventDate = new Date(event.startDate);
      return eventDate >= startDate && eventDate < endDate;
    }).sort((a, b) =>
      new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
  }

  getEventsForToday(userId: string): CalendarEvent[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.getEventsByDateRange(userId, today, tomorrow);
  }

  getEventsForWeek(userId: string): CalendarEvent[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    return this.getEventsByDateRange(userId, today, nextWeek);
  }

  getUpcomingTasks(userId: string): CalendarEvent[] {
    return this.getUserEvents(userId).filter(event =>
      event.type === 'task' &&
      event.status !== 'completed' &&
      event.dueDate
    ).sort((a, b) =>
      new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
    );
  }

  getUpcomingProjects(userId: string): CalendarEvent[] {
    return this.getUserEvents(userId).filter(event => event.type === 'project');
  }

  // Importing the same calendar again updates its events. Everything else the user has stays.
  importCalendar(events: CalendarEvent[], userId: string): void {
    const importedIds = new Set(events.map(event => event.id));
    const kept = this.getAllEvents().filter(
      event => event.userId !== userId || !importedIds.has(event.id)
    );

    this.saveEvents([...kept, ...events.map(event => withDueDate({ ...event, userId }))]);
  }
}
