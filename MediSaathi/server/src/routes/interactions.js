import { Router } from 'express';
import { interactionsRequestSchema } from '@ms/shared';
import { validate } from '../middleware/validate.js';
import { checkInteractions } from '../services/interactions.js';

/** POST /api/interactions/check { generics: [...] } */
export function interactionsRouter({ drugIndex }) {
  const r = Router();
  r.post('/check', validate({ body: interactionsRequestSchema }), (req, res) => {
    res.json(checkInteractions(drugIndex, req.valid.body.generics));
  });
  return r;
}
