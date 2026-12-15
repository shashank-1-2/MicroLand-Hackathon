import { Router } from 'express';
import { drugSearchQuerySchema } from '@ms/shared';
import { validate } from '../middleware/validate.js';

/** GET /api/drugs/search?q=telma&limit=8 */
export function drugsRouter({ drugIndex }) {
  const r = Router();
  r.get('/search', validate({ query: drugSearchQuerySchema }), (req, res) => {
    const { q, limit } = req.valid.query;
    res.json({ results: drugIndex.search(q, limit) });
  });
  return r;
}
