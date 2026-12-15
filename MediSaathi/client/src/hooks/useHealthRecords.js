import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase.js';

/**
 * Live health records for a user (patient or linked caregiver), newest date first.
 * Same-day records: newest created first.
 * @param {string|undefined} uid
 */
export function useHealthRecords(uid) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  useEffect(() => {
    if (!uid) return undefined;
    const q = query(collection(db, 'users', uid, 'healthRecords'), orderBy('date', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const data = snap.docs
          .map((d) => {
            const v = d.data({ serverTimestamps: 'estimate' });
            return { id: d.id, ...v, createdAt: v.createdAt?.toDate?.() ?? null };
          })
          .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? 0) - (a.createdAt ?? 0));
        setState({ data, loading: false, error: null });
      },
      (error) => setState((s) => ({ ...s, loading: false, error })),
    );
  }, [uid]);
  return state;
}
