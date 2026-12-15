import { collection, doc, getDoc, getDocFromCache, getDocs, increment, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
import { SEVERITY_RANK, doctorSuffix, generateDoseEvents, localDateStr } from '@ms/shared';
import { db } from './firebase.js';
import { t } from '../i18n/index.js';
import { useUi } from '../store/ui.js';

const medsCol = (uid) => collection(db, 'users', uid, 'medications');
const doseRef = (uid, id) => doc(db, 'users', uid, 'doseEvents', id);
const alertRef = (uid, id) => doc(db, 'users', uid, 'alerts', id);

/**
 * Save a new medication and its next 7 days of dose events in one batch.
 * Not awaited by callers: works offline (queued) and syncs later.
 * @param {string} uid
 * @param {object} med parsed medicationSchema output
 * @param {string} tz
 * @returns {{ id: string, doses: number, done: Promise<void> }}
 */
export function saveMedication(uid, med, tz) {
  const ref = doc(medsCol(uid));
  const events = generateDoseEvents({ id: ref.id, times: med.times, startDate: med.startDate, endDate: med.endDate }, { tz });
  const batch = writeBatch(db);
  batch.set(ref, { ...med, createdBy: 'user', proposalId: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  for (const e of events) {
    batch.set(doseRef(uid, e.id), {
      medId: ref.id,
      brandName: med.brandName,
      scheduledAt: e.scheduledAt,
      status: 'pending',
      takenAt: null,
      missedAt: null,
      skipReason: null,
      source: null,
    });
  }
  return { id: ref.id, doses: events.length, done: batch.commit() };
}

/** Soft delete (active: false, endDate today → Past medicines) + delete future pending doses. */
export async function deleteMedication(uid, medId, tz) {
  const snap = await getDocs(query(collection(db, 'users', uid, 'doseEvents'), where('medId', '==', medId)));
  const now = Date.now();
  const batch = writeBatch(db);
  batch.update(doc(medsCol(uid), medId), { active: false, endDate: localDateStr(new Date(), tz), updatedAt: serverTimestamp() });
  for (const d of snap.docs) {
    const v = d.data();
    if (v.status === 'pending' && v.scheduledAt.toMillis() > now) batch.delete(d.ref);
  }
  await batch.commit();
}

/**
 * Mark a dose taken: status + stock decrement in one batch. Writes a refill alert
 * when stock crosses the threshold. Returns whether it crossed.
 */
export function markDose(uid, dose, med, source = 'tap') {
  const batch = writeBatch(db);
  batch.update(doseRef(uid, dose.id), { status: 'taken', takenAt: serverTimestamp(), source });
  let refill = false;
  if (med) {
    const per = med.dosePerIntake ?? 1;
    batch.update(doc(medsCol(uid), med.id), { stockCount: increment(-per), updatedAt: serverTimestamp() });
    const before = med.stockCount ?? 0;
    const after = before - per;
    refill = before > med.refillThreshold && after <= med.refillThreshold;
  }
  const done = batch.commit();
  if (refill) {
    // Separate write: rules allow create only, and an existing alert must not fail the dose update.
    setDoc(alertRef(uid, `refill_${med.id}_${localDateStr()}`), {
      type: 'refill',
      message: t('today.refillToast', { brand: med.brandName }),
      medId: med.id,
      brandName: med.brandName,
      createdAt: serverTimestamp(),
      acknowledged: false,
      pushed: false,
    }).catch(() => {});
  }
  return { refill, done };
}

/** Cache first (works offline / at cold start), then server; null if neither answers. */
async function readDoc(ref) {
  try {
    return await getDocFromCache(ref);
  } catch {
    try {
      return await getDoc(ref);
    } catch {
      return null;
    }
  }
}

/**
 * Taken from the notification button (PLAN §8.2.3): same write as the Today button,
 * but loads the dose and medicine first and skips doses already taken or skipped.
 * @returns {Promise<{ dose: object, refill?: boolean, already?: boolean } | null>}
 */
export async function markDoseFromReminder(uid, doseEventId, medId) {
  const [doseSnap, medSnap] = await Promise.all([readDoc(doseRef(uid, doseEventId)), readDoc(doc(medsCol(uid), medId))]);
  if (doseSnap && !doseSnap.exists()) return null; // medicine removed since the reminder was set
  const dose = { id: doseEventId, brandName: '', ...doseSnap?.data() };
  if (dose.status === 'taken' || dose.status === 'skipped') return { dose, already: true };
  const med = medSnap?.exists() ? { id: medId, ...medSnap.data() } : undefined;
  const { refill, done } = markDose(uid, dose, med, 'notification');
  done.catch(() => {});
  return { dose, refill };
}

/** Undo a taken dose (within the undo window): back to pending, stock restored. */
export function undoDose(uid, dose, med) {
  const batch = writeBatch(db);
  batch.update(doseRef(uid, dose.id), { status: 'pending', takenAt: null, source: null });
  if (med) batch.update(doc(medsCol(uid), med.id), { stockCount: increment(med.dosePerIntake ?? 1), updatedAt: serverTimestamp() });
  return batch.commit();
}

/** @param {'unwell'|'out_of_stock'|'other'} reason */
export function skipDose(uid, dose, reason) {
  const batch = writeBatch(db);
  batch.update(doseRef(uid, dose.id), { status: 'skipped', skipReason: reason, source: 'tap' });
  return batch.commit();
}

/**
 * Turn API interactions into user-facing warnings (brand names, doctor suffix).
 * @param {{pair: string[], severity: string}[]} interactions
 * @param {{brandName: string, generics: string[]}[]} meds
 * @param {(g: string) => string} [norm]
 */
export function toWarnings(interactions, meds, norm = (g) => g.toLowerCase()) {
  const brandOf = (g) => meds.find((m) => m.generics.some((x) => norm(x) === g))?.brandName;
  return interactions
    .filter((i) => (SEVERITY_RANK[i.severity] ?? 0) >= SEVERITY_RANK.moderate)
    .map((i) => {
      const [a, b] = i.pair;
      const names = [brandOf(a), brandOf(b)].filter(Boolean);
      const who = names.length === 2 ? t('ix.and', { a: names[0], b: names[1] }) : t('ix.and', { a, b });
      return {
        id: `interaction_${a}_${b}`,
        severity: i.severity,
        pair: i.pair,
        // Every interaction warning ends with the doctor/pharmacist suffix, in the user's language.
        text: t('ix.text', { who, a, b, level: t(`severity.${i.severity}`), suffix: doctorSuffix(useUi.getState().language) }),
        // Split form for the InteractionWarning card (which always renders the suffix itself).
        pairLabel: who,
        body: t('ix.body', { a, b }),
        suffix: doctorSuffix(useUi.getState().language),
        source: i.source,
      };
    });
}

/** Write one interaction alert per warning (create-only; existing ones are ignored). */
export function writeInteractionAlerts(uid, warnings) {
  for (const w of warnings) {
    setDoc(alertRef(uid, w.id), {
      type: 'interaction',
      message: w.text,
      severity: w.severity,
      createdAt: serverTimestamp(),
      acknowledged: false,
      pushed: false,
    }).catch(() => {});
  }
}
