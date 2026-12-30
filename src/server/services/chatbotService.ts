import { HfInference } from '@huggingface/inference';
import { CalendarService } from './calendarService';
import { ChatMessage, CalendarEvent } from '../types';

const MODEL = process.env.HF_MODEL || 'openai/gpt-oss-20b';

export class ChatbotService {
  private hf: HfInference | null;
  private calendarService: CalendarService;

  constructor() {
    const apiKey = process.env.HUGGINGFACE_API_KEY;
    this.hf = apiKey ? new HfInference(apiKey) : null;
    this.calendarService = new CalendarService();
  }

  private getCalendarContext(userId: string): string {
    const today = this.calendarService.getEventsForToday(userId);
    const week = this.calendarService.getEventsForWeek(userId);
    const tasks = this.calendarService.getUpcomingTasks(userId);
    const projects = this.calendarService.getUpcomingProjects(userId);

    return `
You are a helpful calendar assistant. Current date: ${new Date().toLocaleDateString()}, ${new Date().toLocaleTimeString()}.

TODAY'S EVENTS:
${today.length ? today.slice(0, 10).map(e => `- ${e.title} at ${new Date(e.startDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`).join('\n') : 'No events today'}

THIS WEEK'S EVENTS:
${week.length ? week.slice(0, 15).map(e => `- ${e.title} on ${new Date(e.startDate).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})} at ${new Date(e.startDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`).join('\n') : 'No events this week'}

TASKS:
${tasks.length ? tasks.slice(0, 10).map(t => `- ${t.title}${t.dueDate ? ' (due ' + new Date(t.dueDate).toLocaleDateString() + ')' : ''}`).join('\n') : 'No tasks'}

PROJECTS:
${projects.length ? projects.slice(0, 10).map(p => `- ${p.title}`).join('\n') : 'No projects'}

Keep answers concise and friendly. Use bullet points for lists.
`.trim();
  }

  // Reuse bullet formatter
  private formatBullets(list: CalendarEvent[]): string {
    return list
      .slice()
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .map(e => {
        const code = (e.title.split(',')[0] || e.title).trim();
        const t = new Date(e.startDate)
          .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
          .replace(':', '.'); // 10:00 AM -> 10.00 AM
        return `- ${code} * ${t}`;
      })
      .join('\n');
  }

  private formatDay(date: string): string {
    return new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // New: format week grouped by day, separated by one empty row
  private formatWeekByDay(list: CalendarEvent[], locale = 'en-US'): string {
    type Group = { key: string; date: Date; label: string; items: CalendarEvent[] };
    const groupMap = new Map<string, Group>();

    for (const e of list) {
      const d = new Date(e.startDate);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const key = String(dayStart.getTime());
      if (!groupMap.has(key)) {
        groupMap.set(key, {
          key,
          date: dayStart,
          label: d.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' }),
          items: [],
        });
      }
      groupMap.get(key)!.items.push(e);
    }

    const groups = Array.from(groupMap.values()).sort((a, b) => a.date.getTime() - b.date.getTime());

    let out = '';
    for (const g of groups) {
      // Day header, then bullets, then one empty line between days
      out += `${g.label}\n\n${this.formatBullets(g.items)}\n\n`;
    }
    return out.trimEnd();
  }

  // Answers the common questions straight from the calendar, without any AI
  private getSmartFallbackResponse(userId: string, message: string): string {
    const lower = message.toLowerCase();
    const all = this.calendarService.getUserEvents(userId);

    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfterTomorrow = new Date(tomorrow); dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
    const nextWeek = new Date(today); nextWeek.setDate(nextWeek.getDate() + 7);

    if (/\b(tasks?|due)\b/.test(lower)) {
      const list = this.calendarService.getUpcomingTasks(userId).slice(0, 10);
      const lines = list.map(t => `- ${t.title} (due ${this.formatDay(t.dueDate!)})`);
      return `**Upcoming Tasks**\n\n${lines.join('\n') || '- No open tasks'}`;
    }

    if (/\bprojects?\b/.test(lower)) {
      const list = this.calendarService.getUpcomingProjects(userId).slice(0, 10);
      const lines = list.map(p => `- ${p.title} (${this.formatDay(p.startDate)})`);
      return `**My Projects**\n\n${lines.join('\n') || '- No projects'}`;
    }

    if (/\b(today|now)\b/.test(lower)) {
      const list = all.filter(e => {
        const d = new Date(e.startDate);
        return d >= today && d < tomorrow;
      });
      return `**Today's Schedule**\n\n${list.length ? this.formatBullets(list) : '- No events today'}`;
    }

    if (lower.includes('tomorrow')) {
      const list = all.filter(e => {
        const d = new Date(e.startDate);
        return d >= tomorrow && d < dayAfterTomorrow;
      });
      return `**Tomorrow**\n\n${list.length ? this.formatBullets(list) : '- No events tomorrow'}`;
    }

    if (lower.includes('week') || lower.includes('coming up')) {
      const list = all.filter(e => {
        const d = new Date(e.startDate);
        return d >= today && d < nextWeek;
      });
      return `**This Week**\n\n${list.length ? this.formatWeekByDay(list) : '- No events this week'}`;
    }

    // NEXT CLASS/EVENT
    if (lower.includes('next') && (lower.includes('class') || lower.includes('event'))) {
      const upcoming = all
        .filter(e => new Date(e.startDate) > new Date())
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

      if (!upcoming.length) return '📅 You have no upcoming events.';

      const n = upcoming[0];
      const d = new Date(n.startDate);
      const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).replace(':', '.');
      const day = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
      const code = (n.title.split(',')[0] || n.title).trim();
      return `**Your Next Event**\n\n- ${code} * ${time}\n${day}`;
    }

    // Brief default
    const todayList = all.filter(e => {
      const d = new Date(e.startDate);
      return d >= today && d < tomorrow;
    });
    return todayList.length
      ? `**Today's Schedule**\n\n${this.formatBullets(todayList)}`
      : 'No events today. Ask "What’s tomorrow?" or "What’s this week?"';
  }

  private async askAI(userId: string, message: string, history: ChatMessage[]): Promise<string> {
    const out = await this.hf!.chatCompletion({
      model: MODEL,
      messages: [
        { role: 'system', content: this.getCalendarContext(userId) },
        ...history.slice(-4).map(h => ({
          role: h.role === 'assistant' ? 'assistant' : 'user',
          content: String(h.content)
        })),
        { role: 'user', content: message }
      ],
      max_tokens: 800,
      temperature: 0.7
    });

    const answer = out.choices[0]?.message?.content?.trim();
    if (!answer) throw new Error('The AI gave an empty answer');
    return answer;
  }

  async chat(
    userId: string,
    message: string,
    history: ChatMessage[] = []
  ): Promise<{ response: string; history: ChatMessage[] }> {
    let response: string;

    if (this.hf) {
      try {
        response = await this.askAI(userId, message, history);
      } catch (err: any) {
        console.error('AI request failed:', err?.message || err);
        response = `${this.getSmartFallbackResponse(userId, message)}\n\n💡 **Tip:** The AI service is unavailable, so this answer comes straight from your calendar.`;
      }
    } else {
      response = this.getSmartFallbackResponse(userId, message);
    }

    const newHistory = [...history,
      { role: 'user' as const, content: message },
      { role: 'assistant' as const, content: response }
    ].slice(-10);

    return { response, history: newHistory };
  }
}
