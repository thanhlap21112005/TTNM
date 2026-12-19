import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import careers from './routes/careers.js';
import profiles from './routes/profiles.js';
import jobs from './routes/jobs.js';
import health from './routes/health.js';
import workflows from './routes/workflows.js';
import growth from './routes/growth.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { env } from './config/env.js';

export const app = express();
/** Khi phát triển: cho phép thêm web PWA (Vite 5173) và app di động chạy trên trình duyệt (Expo Web 8081) từ localhost/mạng LAN. */
const devOrigins = env.production ? [] : [/^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+):(5173|8081)$/];
app.use(cors({ origin: [...env.clientOrigins, ...devOrigins] }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: env.production ? 20 : 200, standardHeaders: true, legacyHeaders: false }), auth);
app.use('/api/v1/health', health);
app.use('/api/v1/careers', careers);
app.use('/api/v1/profiles', profiles);
app.use('/api/v1/jobs', jobs);
app.use('/api/v1', growth);
app.use('/api/v1', workflows);
app.use(notFound);
app.use(errorHandler);
