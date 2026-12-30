import { Response } from 'express';
import { ChatbotService } from '../services/chatbotService';
import { AuthRequest } from '../middleware/auth';

const chatbotService = new ChatbotService();

export const handleChat = async (req: AuthRequest, res: Response) => {
  try {
    const { message, conversationHistory } = req.body;

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const history = Array.isArray(conversationHistory) ? conversationHistory : [];
    res.json(await chatbotService.chat(req.user!.id, message, history));
  } catch (err: any) {
    console.error('Chat error:', err?.stack || err);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
};
