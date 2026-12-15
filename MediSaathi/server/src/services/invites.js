import { randomInt } from 'node:crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { AppError } from '../lib/errors.js';

export const INVITE_TTL_MS = 10 * 60_000;
const ALREADY_EXISTS = 6;

/**
 * Create invites/{code} (random 6 digits, retried on collision).
 * @param {FirebaseFirestore.Firestore} db
 * @param {{ uid: string, name: string }} patient
 * @param {number} [now]
 * @returns {Promise<{ code: string, expiresAt: string }>}
 */
export async function createInvite(db, patient, now = Date.now()) {
  const expiresAt = new Date(now + INVITE_TTL_MS);
  for (let i = 0; i < 5; i++) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    try {
      await db.collection('invites').doc(code).create({
        patientUid: patient.uid,
        patientName: patient.name ?? '',
        expiresAt: Timestamp.fromDate(expiresAt),
      });
      return { code, expiresAt: expiresAt.toISOString() };
    } catch (err) {
      if (err?.code !== ALREADY_EXISTS) throw err;
    }
  }
  throw new AppError('INVITE_FAILED', 503, 'Could not create a code. Please try again.');
}

/**
 * Link a caregiver to the patient behind an invite code, in one transaction.
 * @param {FirebaseFirestore.Firestore} db
 * @param {string} caregiverUid
 * @param {string} code
 * @param {number} [now]
 * @returns {Promise<{ patientUid: string, patientName: string }>}
 */
export async function linkWithCode(db, caregiverUid, code, now = Date.now()) {
  const users = db.collection('users');
  const invRef = db.collection('invites').doc(code);
  return db.runTransaction(async (tx) => {
    const inv = await tx.get(invRef);
    if (!inv.exists) throw new AppError('INVITE_INVALID', 404, 'This code is not valid.');
    const { patientUid, patientName, expiresAt } = inv.data();
    if (expiresAt.toMillis() < now) throw new AppError('INVITE_EXPIRED', 410, 'This code has expired.');
    if (patientUid === caregiverUid) throw new AppError('INVITE_INVALID', 400, 'This code is not valid.');
    const patient = await tx.get(users.doc(patientUid));
    if (!patient.exists || patient.data().role !== 'patient') {
      throw new AppError('INVITE_INVALID', 404, 'This code is not valid.');
    }
    tx.update(users.doc(patientUid), { caregiverIds: FieldValue.arrayUnion(caregiverUid), updatedAt: FieldValue.serverTimestamp() });
    tx.update(users.doc(caregiverUid), { patientIds: FieldValue.arrayUnion(patientUid), updatedAt: FieldValue.serverTimestamp() });
    tx.delete(invRef);
    return { patientUid, patientName };
  });
}

/**
 * Remove the link between a patient and a caregiver (either side may call).
 * @param {FirebaseFirestore.Firestore} db
 * @param {string} patientUid
 * @param {string} caregiverUid
 */
export async function unlink(db, patientUid, caregiverUid) {
  const users = db.collection('users');
  const batch = db.batch();
  batch.update(users.doc(patientUid), { caregiverIds: FieldValue.arrayRemove(caregiverUid), updatedAt: FieldValue.serverTimestamp() });
  batch.update(users.doc(caregiverUid), { patientIds: FieldValue.arrayRemove(patientUid), updatedAt: FieldValue.serverTimestamp() });
  await batch.commit();
}
