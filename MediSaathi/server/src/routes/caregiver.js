import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { linkCodeSchema } from '@ms/shared';
import { validate } from '../middleware/validate.js';
import { requireRole, invalidateProfile } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import { db as defaultDb } from '../lib/firebase.js';
import { createInvite, linkWithCode, unlink } from '../services/invites.js';

/**
 * /api/caregiver: invite (patient), link (caregiver), links (both), unlink (both).
 * @param {{ db?: () => FirebaseFirestore.Firestore }} [deps]
 */
export function caregiverRouter(deps = {}) {
  const db = deps.db ?? defaultDb;
  const r = Router();

  // 5 link attempts per minute per user, to stop code brute-forcing.
  const linkLimit = rateLimit({
    windowMs: 60_000,
    limit: 5,
    keyGenerator: (req) => req.user.uid,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError('RATE_LIMITED', 429, 'Too many tries. Please wait a minute.')),
  });

  r.post('/invite', requireRole('patient'), async (req, res) => {
    res.json(await createInvite(db(), { uid: req.user.uid, name: req.profile.name }));
  });

  r.post('/link', requireRole('caregiver'), linkLimit, validate({ body: linkCodeSchema }), async (req, res) => {
    const out = await linkWithCode(db(), req.user.uid, req.valid.body.code);
    invalidateProfile(req.user.uid);
    invalidateProfile(out.patientUid);
    res.json(out);
  });

  // Names of the people linked to me (patients cannot read caregiver docs through the rules).
  r.get('/links', async (req, res) => {
    const field = req.profile?.role === 'patient' ? 'caregiverIds' : 'patientIds';
    const me = await db().collection('users').doc(req.user.uid).get();
    const ids = me.data()?.[field] ?? [];
    const docs = ids.length ? await db().getAll(...ids.map((id) => db().collection('users').doc(id))) : [];
    res.json({ links: docs.filter((d) => d.exists).map((d) => ({ uid: d.id, name: d.data().name ?? '' })) });
  });

  r.delete('/link/:otherUid', async (req, res) => {
    const other = req.params.otherUid;
    const isPatient = req.profile?.role === 'patient';
    const [patientUid, caregiverUid] = isPatient ? [req.user.uid, other] : [other, req.user.uid];
    await unlink(db(), patientUid, caregiverUid);
    invalidateProfile(patientUid);
    invalidateProfile(caregiverUid);
    res.json({ ok: true });
  });

  return r;
}
