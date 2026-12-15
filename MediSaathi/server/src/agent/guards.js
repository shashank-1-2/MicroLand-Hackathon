import { DDINTER_SOURCE, SEVERITY_RANK, buildSchedule, doctorSuffix, pairKey, proposalSchema } from '@ms/shared';
import { checkInteractions } from '../services/interactions.js';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const TXT = {
  en: {
    unresolved: (n) => `We couldn't identify "${n}". Please check the name or add it manually.`,
    interact: (a, b, level) => `${a} and ${b} may interact (${level} risk).`,
    level: { major: 'high', moderate: 'moderate', minor: 'low', unknown: 'unknown' },
    reminders: (n) => (n === 1 ? '1 reminder a day' : `${n} reminders a day`),
    safe: 'For any change to your medicines, please talk to your doctor.',
  },
  hi: {
    unresolved: (n) => `हम "${n}" को पहचान नहीं पाए। कृपया नाम जाँचें या इसे खुद जोड़ें।`,
    interact: (a, b, level) => `${a} और ${b} साथ में असर कर सकती हैं (${level} जोखिम)।`,
    level: { major: 'ज़्यादा', moderate: 'मध्यम', minor: 'कम', unknown: 'अज्ञात' },
    reminders: (n) => `रोज़ ${n} रिमाइंडर`,
    safe: 'दवा में कोई भी बदलाव करने के लिए कृपया अपने डॉक्टर से बात करें।',
  },
};

// Dose-change / stop-medicine language (EN + HI). A hit replaces the whole sentence (PLAN §10.5 #6).
const FORBIDDEN = [
  /\b(increase|double|halve|reduce|lower|raise)\b[^.!?।]*\b(dose|dosage|tablets?|pills?|medicines?|medication)\b/i,
  /\b(stop|quit|discontinue)\s+(taking|using|your|the|this|that)\b/i,
  /\bskip\s+(your|a|the|this|that)\s+(dose|medicine|tablet|pill)/i,
  /\b(take|add)\s+(an?\s+)?(extra|additional|more)\s+(dose|tablet|pill)/i,
  /\bchange\s+(your|the)\s+(dose|dosage|medicine)/i,
  /(बंद\s*कर|खुराक\s*(बढ़ा|घटा|कम\s*कर|दोगुनी)|दोगुनी\s*(खुराक|दवा)|दवा\s*छोड़|गोली\s*छोड़|ज़्यादा\s*गोली\s*लें)/,
];

/** Replace sentences with dose-change language. @param {string} text @param {string} safe */
export function filterForbidden(text, safe) {
  if (!text) return text;
  const parts = text.split(/(?<=[.!?।])\s+/);
  let hit = false;
  const out = parts.map((s) => {
    if (FORBIDDEN.some((re) => re.test(s))) {
      hit = true;
      return safe;
    }
    return s;
  });
  return hit ? [...new Set(out)].join(' ') : text;
}

/** Append the localized doctor suffix if missing. */
export function withSuffix(text, locale) {
  const suffix = doctorSuffix(locale);
  const t = String(text ?? '').trim();
  if (t.endsWith(suffix)) return t.slice(0, 500);
  return `${t.slice(0, 498 - suffix.length)} ${suffix}`.trim();
}

const digits = (s) => (String(s).match(/\d+(\.\d+)?/g) ?? []).join('/');

/**
 * Resolve a proposed medicine against the drug index. A fuzzy match whose numbers differ
 * from what the user said (e.g. "Telma 20" → "Telma 40") is rejected: a wrong strength is unsafe.
 */
export function resolveMed(drugIndex, m) {
  const r = drugIndex.resolve(m.brand);
  if (!r) return null;
  const said = digits(m.brand);
  if (said && digits(r.brand) !== said && digits(r.strength) !== said) return null;
  return r;
}

/**
 * Deterministic safety guards over a schema-valid proposal (PLAN §10.5 #2–#6).
 * @param {import('zod').infer<typeof proposalSchema>} proposal
 * @param {{ drugIndex: object, mealTimes?: object, currentMeds?: {brand: string, generics: string[]}[], locale?: 'en'|'hi' }} ctx
 */
export function applyGuards(proposal, { drugIndex, mealTimes, currentMeds = [], locale = 'en' }) {
  const L = TXT[locale] ?? TXT.en;
  const p = structuredClone(proposal);
  const warnings = [];
  const reasons = [...p.reasons];

  // #2 Ground truth for medicines (+ #3 schedule). Medicines the user already takes are never re-added.
  const meds = [];
  const seen = new Set();
  const already = new Set(currentMeds.map((c) => String(c.brand).toLowerCase()));
  for (const m of p.kind === 'schedule' ? p.medications : []) {
    const r = resolveMed(drugIndex, m);
    if (!r) {
      warnings.push({ text: L.unresolved(m.brand), severity: 'unknown', source: 'MediSaathi' });
      continue;
    }
    if (seen.has(r.id) || already.has(r.brand.toLowerCase())) continue;
    seen.add(r.id);
    // A once-daily medicine the model timed in the evening ("at night") keeps the night slot.
    const slot = m.preferredSlot ?? (m.frequency === 'once' && HHMM.test(m.times?.[0] ?? '') && Number(m.times[0].slice(0, 2)) >= 15 ? 'night' : undefined);
    m.preferredSlot = slot;
    let frequency = m.frequency;
    let times;
    if (frequency === 'custom') {
      times = [...new Set((m.times ?? []).filter((t) => HHMM.test(t)))].sort();
      if (!times.length) frequency = r.defaultFrequency ?? 'once';
    }
    if (frequency !== 'custom') times = buildSchedule({ ...m, frequency }, mealTimes);
    meds.push({ ...m, brand: r.brand, generics: r.generics, strength: r.strength, form: r.form, frequency, times });
  }
  p.medications = meds;

  // Reminders count is computed, never taken from the model.
  const count = meds.reduce((n, m) => n + m.times.length, 0);
  p.reminders = { count, description: count ? L.reminders(count) : '' };

  // #4 Ground truth for interactions: severity only from DDInter; omitted pairs are appended.
  const brandOf = new Map();
  for (const m of [...currentMeds, ...meds]) for (const g of m.generics ?? []) brandOf.set(drugIndex.normalizeGeneric(g), m.brand);
  const found = checkInteractions(drugIndex, [...brandOf.keys()]).interactions;
  const byKey = new Map(found.map((i) => [pairKey(i.pair[0], i.pair[1]), i]));
  const covered = new Set();
  for (const w of p.warnings) {
    if (w.pair) {
      const key = pairKey(drugIndex.normalizeGeneric(w.pair[0]), drugIndex.normalizeGeneric(w.pair[1]));
      const hit = byKey.get(key);
      if (!hit || covered.has(key)) continue; // not confirmed by DDInter → dropped
      covered.add(key);
      // Our reviewed wording (EN/HI) replaces the model's, so the fact and its phrasing are both fixed.
      const [a, b] = hit.pair;
      warnings.push({ text: L.interact(brandOf.get(a) ?? a, brandOf.get(b) ?? b, L.level[hit.severity] ?? hit.severity), severity: hit.severity, pair: hit.pair, source: DDINTER_SOURCE });
    } else {
      warnings.push({ text: w.text, severity: 'unknown', source: w.source === DDINTER_SOURCE ? 'MediSaathi' : w.source.slice(0, 100) || 'MediSaathi' });
    }
  }
  for (const [key, i] of byKey) {
    if (covered.has(key)) continue;
    const [a, b] = i.pair;
    warnings.push({
      text: L.interact(brandOf.get(a) ?? a, brandOf.get(b) ?? b, L.level[i.severity] ?? i.severity),
      severity: i.severity,
      pair: i.pair,
      source: DDINTER_SOURCE,
    });
  }

  // #5 Wording + #6 forbidden content.
  p.warnings = warnings
    .map((w) => ({ ...w, text: withSuffix(filterForbidden(w.text.replace(doctorSuffix(locale), '').trim(), L.safe), locale) }))
    .sort((a, b) => (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0))
    .slice(0, 20);
  p.summary = filterForbidden(p.summary, L.safe).slice(0, 400);
  p.precautions = p.precautions.map((s) => filterForbidden(s, L.safe).slice(0, 200));
  p.reasons = reasons.map((r) => ({ item: r.item, why: filterForbidden(r.why, L.safe).slice(0, 400) }));
  if (p.answer) p.answer = filterForbidden(p.answer, L.safe).slice(0, 1000);

  return proposalSchema.parse(p);
}
