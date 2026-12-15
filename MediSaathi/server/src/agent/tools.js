import { TZ_DEFAULT, buildSchedule, localDateStr, localDayRange } from '@ms/shared';
import { formatInTimeZone } from 'date-fns-tz';
import { checkInteractions } from '../services/interactions.js';

const brief = (b) =>
  b && {
    id: b.id,
    brand: b.brand,
    generics: b.generics,
    strength: b.strength,
    form: b.form,
    defaultMealRelation: b.defaultMealRelation,
    defaultFrequency: b.defaultFrequency,
  };

/** Active medications (only the fields the agent needs). */
export async function loadCurrentMeds(db, uid) {
  const snap = await db.collection('users').doc(uid).collection('medications').where('active', '==', true).get();
  return snap.docs.map((d) => {
    const m = d.data();
    return { id: d.id, brand: m.brandName, generics: m.generics ?? [], strength: m.strength ?? '', times: m.times ?? [], mealRelation: m.mealRelation };
  });
}

/**
 * Deterministic tool implementations (PLAN §10.3). Read-only: no tool writes data.
 * @param {{ drugIndex: ReturnType<import('../services/drugIndex.js').createDrugIndex>, db: () => FirebaseFirestore.Firestore }} deps
 */
export function createTools({ drugIndex, db }) {
  return {
    search_drug({ name } = {}) {
      if (!name || typeof name !== 'string') return { error: 'name is required' };
      const match = drugIndex.resolve(name);
      const alternatives = drugIndex
        .search(name, 4)
        .filter((b) => b.id !== match?.id)
        .map((b) => ({ brand: b.brand, generics: b.generics, strength: b.strength }));
      return { match: brief(match), alternatives };
    },

    async get_current_medications(_args, ctx) {
      if (!ctx.currentMeds) ctx.currentMeds = await loadCurrentMeds(db(), ctx.uid);
      return ctx.currentMeds.map(({ id: _id, ...m }) => m);
    },

    async get_today_doses(_args, ctx) {
      const tz = ctx.tz ?? TZ_DEFAULT;
      const [from, to] = localDayRange(localDateStr(new Date(), tz), tz);
      const snap = await db()
        .collection('users')
        .doc(ctx.uid)
        .collection('doseEvents')
        .where('scheduledAt', '>=', from)
        .where('scheduledAt', '<', to)
        .orderBy('scheduledAt')
        .get();
      return snap.docs.map((d) => {
        const v = d.data();
        return { time: formatInTimeZone(v.scheduledAt.toDate(), tz, 'HH:mm'), brand: v.brandName, status: v.status };
      });
    },

    async check_interactions({ generics } = {}, ctx) {
      if (!Array.isArray(generics)) return { error: 'generics must be an array' };
      if (!ctx.currentMeds) ctx.currentMeds = await loadCurrentMeds(db(), ctx.uid);
      const all = [...generics, ...ctx.currentMeds.flatMap((m) => m.generics)];
      const r = checkInteractions(drugIndex, all);
      return { interactions: r.interactions.map((i) => ({ pair: i.pair, severity: i.severity, source: i.source.name })), unknown: r.unknown };
    },

    build_schedule({ medications } = {}, ctx) {
      if (!Array.isArray(medications)) return { error: 'medications must be an array' };
      return medications.map((m) => {
        try {
          const times = buildSchedule(m, ctx.profile?.mealTimes);
          return { brand: m.brand, times, explanation: `${m.frequency}, ${m.mealRelation ?? 'any'} food, from the user's meal times` };
        } catch (e) {
          return { brand: m.brand, error: e.message };
        }
      });
    },
  };
}
