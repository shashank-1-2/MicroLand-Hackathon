import { createHash, timingSafeEqual } from 'node:crypto';
import { AppError } from '../lib/errors.js';

const digest = (s) => createHash('sha256').update(String(s)).digest();

/** Shared-secret header check for /jobs/*, compared in constant time. */
export function jobsAuth(secret) {
  const want = digest(secret);
  return (req, _res, next) => {
    const got = req.get('x-jobs-secret');
    if (!got || !timingSafeEqual(digest(got), want)) return next(new AppError('UNAUTHENTICATED', 401, 'Bad job secret'));
    next();
  };
}
