import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export function notFound(_req, _res, next) {
  next(new AppError('NOT_FOUND', 404, 'Route not found'));
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'BAD_JSON', message: 'Malformed JSON' });
  }
  (req.log ?? logger).error({ err }, 'unhandled error');
  return res.status(500).json({ error: 'INTERNAL', message: 'Something went wrong' });
}
