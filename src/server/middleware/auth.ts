import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    name: string;
  };
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  console.log('\n>>> Auth middleware');
  console.log('Authorization header:', authHeader ? 'Present' : 'Missing');
  console.log('Token:', token ? token.substring(0, 20) + '...' : 'Missing');

  if (!token) {
    console.log('❌ No token provided\n');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET not configured');
    }

    const decoded = jwt.verify(token, jwtSecret) as any;
    console.log('✓ Token decoded successfully');
    console.log('User ID:', decoded.id);
    console.log('User name:', decoded.name);
    
    (req as AuthRequest).user = {
      id: decoded.id,
      name: decoded.name
    };
    
    console.log('✓ User attached to request\n');
    next();
  } catch (error: any) {
    console.error('❌ Token verification failed:', error.message);
    console.error('<<<\n');
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const generateToken = (payload: { id: string; name: string }): string => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET not configured');
  }
  
  return jwt.sign(payload, jwtSecret, { expiresIn: '7d' });
};