import fs from 'fs';
import path from 'path';
import { CalendarEvent } from '../types';

export class CalendarService {
  private calendarPath: string;

  constructor() {
    this.calendarPath = path.join(__dirname, '../../../data/calendars.json');
    this.initializeCalendar();
  }

  private initializeCalendar(): void {
    if (!fs.existsSync(this.calendarPath)) {
      const dir = path.dirname(this.calendarPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.calendarPath, JSON.stringify({ events: [] }, null, 2));
    }
  }

  private getAllEvents(): CalendarEvent[] {
    const data = fs.readFileSync(this.calendarPath, 'utf-8');
    return JSON.parse(data).events;
  }

  private saveEvents(events: CalendarEvent[]): void {
    fs.writeFileSync(this.calendarPath, JSON.stringify({ events }, null, 2));
  }

  getUserEvents(userId: string): CalendarEvent[] {
    const events = this.getAllEvents();
    const userEvents = events.filter(event => event.userId === userId);
    console.log(`>>> getUserEvents: Total=${events.length}, User=${userEvents.length}`);
    return userEvents;
  }

  addEvent(event: CalendarEvent): CalendarEvent {
    const events = this.getAllEvents();
    events.push(event);
    this.saveEvents(events);
    return event;
  }

  getEventsByDateRange(userId: string, startDate: Date, endDate: Date): CalendarEvent[] {
    const events = this.getUserEvents(userId);
    const filtered = events.filter(event => {
      const eventDate = new Date(event.startDate);
      return eventDate >= startDate && eventDate <= endDate;
    });
    
    console.log(`>>> getEventsByDateRange:`);
    console.log(`    Range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
    console.log(`    User events: ${events.length}, In range: ${filtered.length}`);
    if (events.length > 0 && filtered.length === 0) {
      console.log(`    First event date: ${events[0].startDate}`);
    }
    
    return filtered;
  }

  getEventsForToday(userId: string): CalendarEvent[] {
    console.log(`\n>>> getEventsForToday for userId: ${userId}`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const events = this.getEventsByDateRange(userId, today, tomorrow);
    console.log(`    Today's events: ${events.length}\n`);
    return events;
  }

  getEventsForWeek(userId: string): CalendarEvent[] {
    console.log(`\n>>> getEventsForWeek for userId: ${userId}`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const events = this.getEventsByDateRange(userId, today, nextWeek);
    console.log(`    Week's events: ${events.length}\n`);
    return events;
  }

  getUpcomingTasks(userId: string): CalendarEvent[] {
    const events = this.getUserEvents(userId);
    const tasks = events.filter(event => 
      event.type === 'task' && 
      event.status !== 'completed' &&
      event.dueDate
    ).sort((a, b) => 
      new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
    );
    console.log(`>>> getUpcomingTasks: ${tasks.length} tasks`);
    return tasks;
  }

  getUpcomingProjects(userId: string): CalendarEvent[] {
    const events = this.getUserEvents(userId);
    const projects = events.filter(event => event.type === 'project');
    console.log(`>>> getUpcomingProjects: ${projects.length} projects`);
    return projects;
  }

  importCalendar(events: CalendarEvent[], userId: string): void {
    console.log(`\n>>> importCalendar: ${events.length} events for user ${userId}`);
    const allEvents = this.getAllEvents();
    
    // Remove old events from this user
    const filteredEvents = allEvents.filter(e => e.userId !== userId);
    console.log(`    Removed ${allEvents.length - filteredEvents.length} old events`);
    
    // Add new events with userId
    const newEvents = events.map(e => ({ ...e, userId }));
    filteredEvents.push(...newEvents);
    
    this.saveEvents(filteredEvents);
    console.log(`    Total events now: ${filteredEvents.length}\n`);
  }
}