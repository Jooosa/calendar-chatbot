import dotenv from 'dotenv';

// MUST be first - load environment variables before any other imports
dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './routes/auth';
import chatRoutes from './routes/chat';
import calendarRoutes from './routes/calendar';
import importRoutes from './routes/import';

export const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Log all requests
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/import', importRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

app.get('/healthz', (_req, res) => res.status(200).send('ok'));

// The page needs no build step, so src/client is served both in development and after a build.
const clientDir = path.join(__dirname, '../../src/client');
app.use(express.static(clientDir));

// SPA fallback (must be last)
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

// The tests import the app and choose their own port.
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}
