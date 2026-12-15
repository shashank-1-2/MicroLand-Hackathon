import { FieldValue } from 'firebase-admin/firestore';

const ALREADY_EXISTS = 6; // gRPC status code

/**
 * Create users/{uid}/alerts/{alertId} only if it does not exist yet.
 * The deterministic alertId is the idempotency key: a push goes out only when this returns true.
 * @param {FirebaseFirestore.Firestore} db
 * @param {string} uid
 * @param {string} alertId
 * @param {Record<string, unknown>} data
 * @returns {Promise<boolean>} true if created, false if it already existed
 */
export async function createOnce(db, uid, alertId, data) {
  const ref = db.collection('users').doc(uid).collection('alerts').doc(alertId);
  try {
    await ref.create({ acknowledged: false, pushed: false, createdAt: FieldValue.serverTimestamp(), ...data });
    return true;
  } catch (err) {
    if (err?.code === ALREADY_EXISTS) return false;
    throw err;
  }
}
