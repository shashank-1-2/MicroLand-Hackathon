import { Router } from 'express';

/** @param {{ stats?: () => object }} deps */
export function healthRouter(deps = {}) {
  const r = Router();
  r.get('/', (_req, res) => {
    res.json({ ok: true, version: '0.1.0', ...(deps.stats?.() ?? {}) });
  });
  return r;
}
