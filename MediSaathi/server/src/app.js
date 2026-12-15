import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { healthRouter } from './routes/health.js';
import { drugsRouter } from './routes/drugs.js';
import { interactionsRouter } from './routes/interactions.js';
import { caregiverRouter } from './routes/caregiver.js';
import { agentRouter } from './routes/agent.js';
import { jobsRouter } from './routes/jobs.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

/**
 * Express app factory (testable, no listen).
 * @param {{ drugIndex?: ReturnType<import('./services/drugIndex.js').createDrugIndex>, auth?: import('express').RequestHandler, db?: () => FirebaseFirestore.Firestore, runJobs?: () => Promise<object>, mount?: (app: import('express').Express) => void }} [deps]
 */
export function createApp(deps = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind cloudflared
  app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== 'test' }));
  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Allow no-origin (curl, native http) and allowlisted origins. *.trycloudflare.com for the demo tunnel.
        if (!origin || env.CORS_ORIGINS.includes(origin) || /\.trycloudflare\.com$/.test(origin)) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: false,
    })
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.use('/health', healthRouter({ stats: deps.drugIndex?.stats }));
  // Not under /api: shared-secret header instead of a user token.
  if (deps.runJobs) app.use('/jobs', jobsRouter({ secret: env.JOBS_SECRET, runJobs: deps.runJobs }));

  // All /api routes need a verified Firebase ID token.
  const api = express.Router();
  api.use(deps.auth ?? requireAuth());
  if (deps.drugIndex) {
    api.use('/drugs', drugsRouter(deps));
    api.use('/interactions', interactionsRouter(deps));
    api.use('/agent', agentRouter(deps));
  }
  api.use('/caregiver', caregiverRouter(deps));
  app.use('/api', api);
  deps.mount?.(app);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
