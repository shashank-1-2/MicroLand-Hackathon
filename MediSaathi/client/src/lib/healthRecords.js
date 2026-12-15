import { collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';

const recordsCol = (uid) => collection(db, 'users', uid, 'healthRecords');

/**
 * Add a health record. Not awaited by callers: works offline (queued) and syncs later.
 * @param {string} uid @param {{type: string, title: string, date: string, details: string}} rec parsed healthRecordSchema output
 * @returns {Promise<void>}
 */
export function addRecord(uid, rec) {
  return setDoc(doc(recordsCol(uid)), {
    ...rec,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** @param {string} uid @param {string} id @param {object} rec parsed healthRecordSchema output */
export function updateRecord(uid, id, rec) {
  return updateDoc(doc(recordsCol(uid), id), { ...rec, updatedAt: serverTimestamp() });
}

/** @param {string} uid @param {string} id */
export function deleteRecord(uid, id) {
  return deleteDoc(doc(recordsCol(uid), id));
}
