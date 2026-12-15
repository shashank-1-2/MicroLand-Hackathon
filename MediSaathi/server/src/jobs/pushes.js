import { formatInTimeZone } from 'date-fns-tz';
import { TZ_DEFAULT } from '@ms/shared';

/**
 * Caregiver push texts (English, PLAN §0). The in-app alert stays language-neutral; only the push is English.
 * @param {{ name?: string, timezone?: string }} patient
 */
export function missedPushText(patient, { brandName, scheduledAt }) {
  const time = formatInTimeZone(scheduledAt, patient.timezone ?? TZ_DEFAULT, 'h:mm a');
  return { title: 'Missed dose', body: `Missed dose: ${brandName} at ${time} · ${patient.name ?? 'your patient'}` };
}

export function refillPushText(patient, { brandName }) {
  return { title: 'Medicine running low', body: `Running low: ${brandName ?? 'a medicine'} · ${patient.name ?? 'your patient'}` };
}

/**
 * Build the `onNewAlert` hook for checkMissed: push to the patient's caregivers.
 * @param {{ db: FirebaseFirestore.Firestore, send: (uids: string[], msg: object) => Promise<object> }} deps
 */
export function notifyCaregiversOfMissed({ db, send }) {
  return async (uid, alert) => {
    const snap = await db.collection('users').doc(uid).get();
    const patient = snap.exists ? snap.data() : {};
    const caregivers = patient.caregiverIds ?? [];
    if (!caregivers.length) return;
    await send(caregivers, {
      ...missedPushText(patient, alert),
      data: { type: 'missed', patientUid: uid, doseEventId: alert.doseEventId },
    });
  };
}
