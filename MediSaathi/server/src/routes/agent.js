import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { MED_COLORS, SEVERITY_RANK, TZ_DEFAULT, generateDoseEvents, goalSchema, localDateStr, proposalSchema } from '@ms/shared';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { env } from '../config/env.js';
import { db as defaultDb } from '../lib/firebase.js';
import { isEmergency, emergencyResponse } from '../agent/emergency.js';
import { createTools } from '../agent/tools.js';
import { runAgent as defaultRunAgent } from '../agent/runAgent.js';

const PROPOSAL_TTL_MS = 30 * 60_000;
const idParams = z.object({ id: z.string().regex(/^[A-Za-z0-9]{10,40}$/) });
const rejectBody = z.object({ reason: z.string().trim().max(200).optional() });

/**
 * /api/agent: propose (LLM, read-only tools), approve (the ONLY write path), reject.
 * @param {{ drugIndex: object, db?: () => FirebaseFirestore.Firestore, runAgent?: typeof defaultRunAgent }} deps
 */
export function agentRouter(deps) {
  const db = deps.db ?? defaultDb;
  const runAgent = deps.runAgent ?? defaultRunAgent;
  const tools = createTools({ drugIndex: deps.drugIndex, db });
  const r = Router();
  r.use(requireRole('patient'));

  const agentLimit = rateLimit({
    windowMs: 60_000,
    limit: 10,
    keyGenerator: (req) => req.user.uid,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError('RATE_LIMITED', 429, 'Too many requests. Please wait a minute.')),
  });

  r.post('/propose', agentLimit, validate({ body: goalSchema }), async (req, res) => {
    const { goal, locale } = req.valid.body;
    if (isEmergency(goal)) {
      logger.info({ uid: req.user.uid }, 'agent: emergency short-circuit');
      return res.json(emergencyResponse(locale));
    }
    if (!env.GEMINI_API_KEY && !deps.runAgent) throw new AppError('AGENT_DISABLED', 503, 'The assistant is not set up yet.');
    const ctx = { uid: req.user.uid, tz: req.profile?.timezone ?? TZ_DEFAULT, profile: { mealTimes: req.profile?.mealTimes } };
    const started = Date.now();
    const { proposal, model, steps } = await runAgent({ goal, locale, ctx, tools, drugIndex: deps.drugIndex, db });
    const ref = db().collection('agentProposals').doc();
    await ref.set({ uid: req.user.uid, goal, locale, proposal, model, status: 'pending', createdAt: FieldValue.serverTimestamp() });
    // No PHI in logs: only shape and timing.
    logger.info({ uid: req.user.uid, model, steps, ms: Date.now() - started, kind: proposal.kind, meds: proposal.medications.length }, 'agent: proposal');
    res.json({ proposalId: ref.id, proposal });
  });

  async function loadPending(req) {
    const ref = db().collection('agentProposals').doc(req.valid.params.id);
    const snap = await ref.get();
    const p = snap.data();
    if (!snap.exists || p.uid !== req.user.uid) throw new AppError('NOT_FOUND', 404, 'Suggestion not found');
    if (p.status !== 'pending') throw new AppError('ALREADY_DECIDED', 409, 'This suggestion was already handled');
    const created = p.createdAt?.toMillis?.() ?? 0;
    if (Date.now() - created > PROPOSAL_TTL_MS) throw new AppError('EXPIRED', 410, 'This suggestion has expired. Please ask again.');
    return { ref, p };
  }

  r.post('/proposals/:id/approve', validate({ params: idParams }), async (req, res) => {
    const { ref, p } = await loadPending(req);
    const parsed = proposalSchema.safeParse(p.proposal);
    if (!parsed.success) throw new AppError('INVALID_PROPOSAL', 422, 'This suggestion is not valid. Please ask again.');
    const proposal = parsed.data;
    const uid = req.user.uid;
    const tz = req.profile?.timezone ?? TZ_DEFAULT;
    const userRef = db().collection('users').doc(uid);
    const today = localDateStr(new Date(), tz);

    const writes = []; // [ref, data] pairs, committed in chunks of ≤ 450
    const medicationIds = [];
    let doseEventsCreated = 0;
    const activeCount = (await userRef.collection('medications').where('active', '==', true).count().get()).data().count;
    proposal.medications.forEach((m, i) => {
      const medRef = userRef.collection('medications').doc();
      medicationIds.push(medRef.id);
      const med = {
        brandName: m.brand,
        generics: m.generics,
        strength: m.strength,
        form: m.form,
        dosePerIntake: m.dosePerIntake,
        frequency: m.frequency,
        mealRelation: m.mealRelation,
        times: m.times,
        startDate: today,
        endDate: null,
        stockCount: m.stockCount ?? 30,
        refillThreshold: m.refillThreshold ?? 5,
        color: MED_COLORS[(activeCount + i) % MED_COLORS.length],
        notes: '',
        active: true,
        createdBy: 'agent',
        proposalId: ref.id,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };
      writes.push([medRef, med]);
      for (const e of generateDoseEvents({ id: medRef.id, times: m.times, startDate: today }, { tz })) {
        doseEventsCreated++;
        writes.push([
          userRef.collection('doseEvents').doc(e.id),
          { medId: medRef.id, brandName: m.brand, scheduledAt: Timestamp.fromDate(e.scheduledAt), status: 'pending', takenAt: null, missedAt: null, skipReason: null, source: null },
        ]);
      }
    });

    // Interaction alerts (≥ moderate); existing ones are left alone so acknowledgements survive.
    const alertWarnings = proposal.warnings.filter((w) => w.pair && (SEVERITY_RANK[w.severity] ?? 0) >= SEVERITY_RANK.moderate);
    const alertRefs = alertWarnings.map((w) => userRef.collection('alerts').doc(`interaction_${[...w.pair].sort().join('_')}`));
    const existing = alertRefs.length ? await db().getAll(...alertRefs) : [];
    alertWarnings.forEach((w, i) => {
      if (existing[i]?.exists) return;
      writes.push([alertRefs[i], { type: 'interaction', message: w.text, severity: w.severity, createdAt: FieldValue.serverTimestamp(), acknowledged: false, pushed: false }]);
    });

    // The proposal status goes in the LAST chunk, so a failure part-way leaves it pending.
    for (let i = 0; i < writes.length; i += 450) {
      const batch = db().batch();
      for (const [wref, data] of writes.slice(i, i + 450)) batch.set(wref, data);
      if (i + 450 >= writes.length) batch.update(ref, { status: 'approved', decidedAt: FieldValue.serverTimestamp() });
      await batch.commit();
    }
    if (!writes.length) await ref.update({ status: 'approved', decidedAt: FieldValue.serverTimestamp() });
    res.json({ medicationIds, doseEventsCreated });
  });

  r.post('/proposals/:id/reject', validate({ params: idParams, body: rejectBody }), async (req, res) => {
    const { ref } = await loadPending(req);
    await ref.update({ status: 'rejected', decidedAt: FieldValue.serverTimestamp(), ...(req.valid.body.reason ? { rejectReason: req.valid.body.reason } : {}) });
    res.json({ ok: true });
  });

  return r;
}
