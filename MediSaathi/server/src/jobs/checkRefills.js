import { Timestamp } from 'firebase-admin/firestore';
import { refillPushText } from './pushes.js';

/**
 * Relay client-written refill alerts to caregivers (PLAN §9.6): `type == 'refill'`, `pushed == false`,
 * created in the last 24 h → push → `pushed: true`. Marked pushed even with no caregiver, so it runs once.
 * Needs the `alerts` collection-group index (type, pushed, createdAt desc).
 * @param {{
 *   db: FirebaseFirestore.Firestore,
 *   send: (uids: string[], msg: object) => Promise<object>,
 *   now?: number,
 *   log?: { warn: Function },
 * }} deps
 * @returns {Promise<{ found: number, pushed: number }>}
 */
export async function checkRefills({ db, send, now = Date.now(), log }) {
  const since = Timestamp.fromMillis(now - 24 * 60 * 60 * 1000);
  const snap = await db
    .collectionGroup('alerts')
    .where('type', '==', 'refill')
    .where('pushed', '==', false)
    .where('createdAt', '>', since)
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get();

  let pushed = 0;
  for (const doc of snap.docs) {
    const uid = doc.ref.parent.parent.id;
    const alert = doc.data();
    try {
      // Claim first (precondition): a parallel pass or a re-run can't push the same alert twice.
      await doc.ref.update({ pushed: true }, { lastUpdateTime: doc.updateTime });
    } catch {
      continue;
    }
    try {
      const userSnap = await db.collection('users').doc(uid).get();
      const patient = userSnap.exists ? userSnap.data() : {};
      const caregivers = patient.caregiverIds ?? [];
      if (!caregivers.length) continue;
      // Alerts from APKs before 21:10 have no brandName: read it from the medicine.
      let brandName = alert.brandName;
      if (!brandName && alert.medId) {
        const med = await db.collection('users').doc(uid).collection('medications').doc(alert.medId).get();
        brandName = med.exists ? med.data().brandName : undefined;
      }
      await send(caregivers, { ...refillPushText(patient, { brandName }), data: { type: 'refill', patientUid: uid, medId: alert.medId ?? '' } });
      pushed++;
    } catch (err) {
      log?.warn({ err: err?.code ?? err?.message }, 'refill notify failed');
    }
  }
  return { found: snap.size, pushed };
}
