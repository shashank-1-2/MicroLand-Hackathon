import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { time12 } from './time.js';

/** Caregiver (or patient) acknowledges an alert. Rules allow only these two fields. */
export function acknowledgeAlert(patientUid, alertId, byUid) {
  return updateDoc(doc(db, 'users', patientUid, 'alerts', alertId), { acknowledged: true, acknowledgedBy: byUid });
}

/**
 * Alert text in the viewer's language. Missed alerts are written by the server, so they are
 * rendered from their fields; refill/interaction alerts keep the text the patient's app wrote.
 */
export function alertText(alert, t, tz) {
  if (alert.type === 'missed' && alert.brandName && alert.scheduledAt) {
    return t('alert.missedText', { brand: alert.brandName, time: time12(alert.scheduledAt, tz) });
  }
  return alert.message ?? '';
}

/** Days of stock left, or null. */
export function daysLeft(m) {
  const perDay = (m.dosePerIntake ?? 1) * (m.times?.length ?? 1);
  return perDay > 0 ? Math.floor(Math.max(0, m.stockCount ?? 0) / perDay) : null;
}

export const isLowStock = (m) => (m.stockCount ?? 0) <= (m.refillThreshold ?? 0);
