import { AppError } from '../lib/errors.js';

/**
 * zod validation for body/query/params. Parsed values replace the originals
 * (query is read-only in Express 5, so it goes on req.valid.query).
 */
export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    req.valid = req.valid || {};
    for (const [key, schema] of Object.entries({ body, query, params })) {
      if (!schema) continue;
      const r = schema.safeParse(req[key] ?? {});
      if (!r.success) return next(new AppError('VALIDATION', 400, 'Invalid input', r.error.flatten()));
      req.valid[key] = r.data;
    }
    next();
  };
}
