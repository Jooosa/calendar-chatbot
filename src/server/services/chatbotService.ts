import { HfInference } from '@huggingface/inference';
import { CalendarService } from './calendarService';
import { ChatMessage, CalendarEvent } from '../types';

export class ChatbotService {
  private hf: HfInference;
  private calendarService: CalendarService;

  constructor() {
    const apiKey = process.env.HUGGINGFACE_API_KEY;
    if (!apiKey) {
      console.error('ERROR: HUGGINGFACE_API_KEY is not set!');
      throw new Error('HUGGINGFACE_API_KEY is required');
    }
    console.log('ChatbotService: Initializing with Hugging Face API');
    this.hf = new HfInference(apiKey);
    this.calendarService = new CalendarService();
    console.log('ChatbotService: Initialized successfully');
  }

  private getCalendarContext(userId: string): string {
    console.log(`\n>>> Getting calendar for user: ${userId}`);
    
    const today = this.calendarService.getEventsForToday(userId);
    const week = this.calendarService.getEventsForWeek(userId);
    const tasks = this.calendarService.getUpcomingTasks(userId);
    const projects = this.calendarService.getUpcomingProjects(userId);

    console.log(`Calendar counts - Today: ${today.length}, Week: ${week.length}, Tasks: ${tasks.length}, Projects: ${projects.length}`);
    
    if (today.length > 0) console.log('Sample today event:', today[0]);
    if (week.length > 0) console.log('Sample week event:', week[0]);

    return `
You are a helpful calendar assistant. Current date: ${new Date().toLocaleDateString()}, ${new Date().toLocaleTimeString()}.

TODAY'S EVENTS:
${today.length ? today.slice(0, 10).map(e => `- ${e.title} at ${new Date(e.startDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`).join('\n') : 'No events today'}

THIS WEEK'S EVENTS:
${week.length ? week.slice(0, 15).map(e => `- ${e.title} on ${new Date(e.startDate).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})} at ${new Date(e.startDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`).join('\n') : 'No events this week'}

TASKS:
${tasks.length ? tasks.slice(0, 10).map(t => `- ${t.title}${t.dueDate ? ' (due ' + new Date(t.dueDate).toLocaleDateString() + ')' : ''}`).join('\n') : 'No tasks'}

Keep answers concise and friendly. Use bullet points for lists.
`.trim();
  }

  private formatCalendarSummary(events: CalendarEvent[]): string {
    if (events.length === 0) {
      return 'No events found in your calendar.';
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const todayEvents = events.filter(e => {
      const eventDate = new Date(e.startDate);
      return eventDate >= today && eventDate < tomorrow;
    });

    const weekEvents = events.filter(e => {
      const eventDate = new Date(e.startDate);
      return eventDate >= today && eventDate < nextWeek;
    });

    let summary = '📅 **Your Calendar Summary**\n\n';

    // Today's events - cleaner format
    if (todayEvents.length > 0) {
      summary += `**Today (${todayEvents.length} event${todayEvents.length > 1 ? 's' : ''})**\n\n`;
      todayEvents.forEach(event => {
        const time = new Date(event.startDate).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        });
        const courseCode = event.title.split(',')[0]?.trim() || event.title;
        summary += `• **${time}** - ${courseCode}\n`;
      });
      summary += '\n';
    } else {
      summary += '**Today:** No events\n\n';
    }

    // This week's events - cleaner format
    if (weekEvents.length > 0) {
      const byDay = new Map<string, CalendarEvent[]>();
      
      weekEvents.forEach(event => {
        const date = new Date(event.startDate);
        const dayKey = date.toLocaleDateString('en-US', { 
          weekday: 'short', 
          month: 'short', 
          day: 'numeric' 
        });
        if (!byDay.has(dayKey)) {
          byDay.set(dayKey, []);
        }
        byDay.get(dayKey)!.push(event);
      });

      summary += `**This Week (${weekEvents.length} event${weekEvents.length > 1 ? 's' : ''})**\n\n`;
      
      let count = 0;
      for (const [day, dayEvents] of byDay) {
        if (count >= 5) {
          summary += `_...and more events later this week_\n`;
          break;
        }
        summary += `**${day}** - ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}\n`;
        
        dayEvents.slice(0, 3).forEach(event => {
          const courseCode = event.title.split(',')[0]?.trim() || event.title;
          summary += `  • ${courseCode}\n`;
        });
        
        if (dayEvents.length > 3) {
          summary += `  • _...and ${dayEvents.length - 3} more_\n`;
        }
        summary += '\n';
        count++;
      }
    } else {
      summary += '**This Week:** No events\n';
    }

    return summary;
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

  // Update the "week" branch in getSmartFallbackResponse to use the grouped format
  private getSmartFallbackResponse(userId: string, message: string): string {
    const lower = message.toLowerCase();
    const all = this.calendarService.getUserEvents(userId);

    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfterTomorrow = new Date(tomorrow); dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
    const nextWeek = new Date(today); nextWeek.setDate(nextWeek.getDate() + 7);

    if (lower.includes('today') || lower.includes('now')) {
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
      return `**Your Next Class**\n\n- ${code} * ${time}\n${day}`;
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

  async chat(
    userId: string,
    message: string,
    history: ChatMessage[] = []
  ): Promise<{ response: string; history: ChatMessage[] }> {
    try {
      console.log(`\n=== CHAT REQUEST ===`);
      console.log(`User: ${userId}, Message: "${message}", History: ${history.length} msgs`);
      
      const context = this.getCalendarContext(userId);

      const recentHistory = history.slice(-4);
      
      let prompt = context + '\n\nConversation:\n';
      for (const h of recentHistory) {
        prompt += `${h.role === 'assistant' ? 'Assistant' : 'User'}: ${h.content}\n`;
      }
      prompt += `User: ${message}\nAssistant:`;

      console.log(`Prompt length: ${prompt.length} chars`);
      console.log('Calling HF API...');

      const out = await this.hf.textGeneration({
        model: 'mistralai/Mistral-7B-Instruct-v0.2',
        inputs: prompt,
        parameters: {
          max_new_tokens: 250,
          temperature: 0.7,
          top_p: 0.9,
          return_full_text: false,
          repetition_penalty: 1.1
        },
        options: { wait_for_model: true, use_cache: false, provider: 'hf-inference' } // important
      });

      const assistantMessage = (out?.generated_text || 'Sorry, I could not generate a response.').trim();
      console.log(`Response length: ${assistantMessage.length} chars`);

      const newHistory = [...history, 
        { role: 'user' as const, content: message },
        { role: 'assistant' as const, content: assistantMessage }
      ].slice(-10);

      console.log(`=== CHAT SUCCESS ===\n`);
      return { response: assistantMessage, history: newHistory };
      
    } catch (err: any) {
      console.error('\n=== CHAT ERROR ===');
      console.error('Error message:', err?.message || err);
      console.error('Error status:', err?.status);
      console.error('Error response:', err?.response?.data);
      console.error('Full error:', JSON.stringify(err, null, 2));
      if (err?.status) console.error('HTTP status:', err.status);

      // Smart fallback that can answer specific questions
      const smart = this.getSmartFallbackResponse(userId, message);
      const fallback = `${smart}\n\n💡 **Tip:** The AI service is unavailable. Try: • Quick action buttons on the left • "What's today?" • "What's this week?"`;

      const newHistory = [...history,
        { role: 'user' as const, content: message },
        { role: 'assistant' as const, content: fallback }
      ].slice(-10);

      return { response: fallback, history: newHistory };
    }
  }
}
