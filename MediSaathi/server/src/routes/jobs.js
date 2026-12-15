import { Router } from 'express';
import { jobsAuth } from '../middleware/jobsAuth.js';

/**
 * POST /jobs/check-missed (secret header). Runs the same work as the in-process loop.
 * @param {{ secret: string, runJobs: () => Promise<object> }} deps
 */
export function jobsRouter({ secret, runJobs }) {
  const r = Router();
  r.post('/check-missed', jobsAuth(secret), async (_req, res) => {
    res.json(await runJobs());
  });
  return r;
}
