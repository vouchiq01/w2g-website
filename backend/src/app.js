import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { publicRouter } from './routes/public.js';
import { trackRouter } from './routes/track.js';
import { adminRouter } from './routes/admin.js';
import { uploadDir } from './storage.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin(origin, done) {
      const local = !config.isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
      done(null, !origin || local || config.frontendUrls.includes(origin));
    },
    exposedHeaders: ['Content-Disposition'],
  }));
  app.use(express.json({ limit: '300kb' }));
  app.use('/uploads', express.static(uploadDir, { maxAge: '30d' }));

  app.get('/health', (req, res) => res.json({ ok: true }));
  app.use('/api/admin', adminRouter);
  app.use('/api', trackRouter);
  app.use('/api', publicRouter);

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((err, req, res, _next) => {
    const status = err.status || err.statusCode || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
    if (status >= 500) console.error(err);
    const message = status === 500 ? 'Something went wrong. Please try again.'
      : err.code === 'LIMIT_FILE_SIZE' ? 'Photos must be under 8 MB.' : err.message;
    res.status(status).json({ error: message });
  });
  return app;
}
