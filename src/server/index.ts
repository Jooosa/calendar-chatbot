import dotenv from 'dotenv';

// MUST be first - load environment variables before any other imports
dotenv.config();

// DEBUG: Check if env vars loaded
console.log('\n=== ENVIRONMENT CHECK ===');
console.log('PORT:', process.env.PORT);
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Set' : 'MISSING');
console.log('HUGGINGFACE_API_KEY:', process.env.HUGGINGFACE_API_KEY ? `Set (${process.env.HUGGINGFACE_API_KEY.substring(0, 10)}...)` : 'MISSING');
console.log('=========================\n');

import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './routes/auth';
import chatRoutes from './routes/chat';
import calendarRoutes from './routes/calendar';
import importRoutes from './routes/import';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Log all requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// After creating app and registering API routes:
const clientDir =
  process.env.NODE_ENV === 'production'
    ? path.resolve(__dirname, '../client')      // dist/server/../client = dist/client
    : path.resolve(__dirname, '../../client');  // src/server/../../client = src/client

app.use(express.static(clientDir));

app.get('/healthz', (_req, res) => res.status(200).send('ok'));

// SPA fallback (must be last)
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
