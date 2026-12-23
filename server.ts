import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './backend/config/env.js';
import { initDatabase } from './backend/db/store.js';
import authRoutes from './backend/routes/authRoutes.js';
import entityRoutes from './backend/routes/entityRoutes.js';
import dashboardRoutes from './backend/routes/dashboardRoutes.js';
import aiRoutes from './backend/routes/aiRoutes.js';
import { errorHandler } from './backend/middleware/auth.js';
import { attachSocketHandlers } from './backend/socket/socketHandler.js';

async function bootstrap() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  const server = http.createServer(app);

  // Configure CORS safely without wildcard on authenticated endpoints
  const corsOrigin = (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
    if (!origin) return cb(null, true);
    if (
      env.NODE_ENV !== 'production' ||
      env.ALLOWED_ORIGINS.includes(origin) ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.endsWith('.run.app')
    ) {
      return cb(null, true);
    }
    return cb(new Error('CORS origin not allowed'));
  };

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  const io = new SocketIOServer(server, {
    cors: { origin: corsOrigin, credentials: true },
    path: '/socket.io',
  });
  app.set('io', io);
  attachSocketHandlers(io);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'scholaris-lms' });
  });

  // Mount backend API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api', entityRoutes);

  // Error handler for API routes
  app.use('/api', errorHandler);

  // Serve Vite dev middleware in development or static dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[Scholaris] Server running on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Scholaris] Fatal bootstrap error:', err);
  process.exit(1);
});
