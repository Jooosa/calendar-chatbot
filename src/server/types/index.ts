export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  type: 'event' | 'task' | 'project';
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: 'pending' | 'in-progress' | 'completed';
  userId?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}