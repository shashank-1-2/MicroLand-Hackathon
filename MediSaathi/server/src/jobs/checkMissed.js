import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { createOnce } from '../services/alerts.js';

/**
 * Mark past-grace pending doses as missed and create one `missed_<doseId>` alert each.
 * Idempotent: the alert id is deterministic and created with `.create()`, so
 * `onNewAlert` (push, M7P) runs only the first time.
 * @param {{
 *   db: FirebaseFirestore.Firestore,
 *   graceMinutes: number,
 *   now?: number,
 *   onNewAlert?: (uid: string, alert: { doseEventId: string, medId: string, brandName: string, scheduledAt: Date }) => Promise<void>,
 *   log?: { warn: Function },
 * }} deps
 * @returns {Promise<{ found: number, marked: number, alerts: number }>}
 */
export async function checkMissed({ db, graceMinutes, now = Date.now(), onNewAlert, log }) {
  const cutoff = Timestamp.fromMillis(now - graceMinutes * 60_000);
  const snap = await db
    .collectionGroup('doseEvents')
    .where('status', '==', 'pending')
    .where('scheduledAt', '<', cutoff)
    .limit(300)
    .get();

  let marked = 0;
  let alerts = 0;
  for (const doc of snap.docs) {
    const uid = doc.ref.parent.parent.id;
    const d = doc.data();
    try {
      // Precondition: skip if the patient changed the dose since we read it (e.g. Taken just now).
      await doc.ref.update({ status: 'missed', missedAt: FieldValue.serverTimestamp() }, { lastUpdateTime: doc.updateTime });
      marked++;
    } catch {
      continue;
    }
    const scheduledAt = d.scheduledAt.toDate();
    const alert = { doseEventId: doc.id, medId: d.medId, brandName: d.brandName, scheduledAt };
    const created = await createOnce(db, uid, `missed_${doc.id}`, {
      type: 'missed',
      medId: d.medId,
      doseEventId: doc.id,
      brandName: d.brandName,
      scheduledAt: d.scheduledAt,
      message: `Missed dose: ${d.brandName}`,
    });
    if (!created) continue;
    alerts++;
    try {
      await onNewAlert?.(uid, alert);
    } catch (err) {
      log?.warn({ err: err?.code ?? err?.message }, 'missed-dose notify failed');
    }
  }
  return { found: snap.size, marked, alerts };
}
