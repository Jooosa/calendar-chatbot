import { Request, Response } from 'express';
import { ChatbotService } from '../services/chatbotService';

const chatbotService = new ChatbotService();

export const handleChat = async (req: Request, res: Response) => {
  try {
    console.log('\n>>> Chat endpoint hit');
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('User object:', (req as any).user);
    
    const user = (req as any).user;
    
    if (!user || !user.id) {
      console.error('❌ No user in request - auth middleware might not be working');
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const userId = user.id;
    const { message, conversationHistory } = req.body;

    console.log('User ID:', userId);
    console.log('User name:', user.name || 'unknown');
    console.log('Message:', message);
    console.log('History length:', conversationHistory?.length || 0);

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`Processing chat for user ${userId}...`);
    const result = await chatbotService.chat(userId, message, conversationHistory || []);
    return res.json(result);
    
  } catch (err: any) {
    console.error('\n>>> CHAT CONTROLLER ERROR');
    console.error(err?.stack || err);
    console.error('<<<\n');
    return res.status(500).json({
      error: 'Failed to process chat message',
      details: err?.message || 'Unknown error'
    });
  }
};
