import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase.js';

/**
 * Live alerts for a user, newest first (last 50).
 * @param {string|undefined} uid
 */
export function useAlerts(uid) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  useEffect(() => {
    if (!uid) return undefined;
    const q = query(
      collection(db, 'users', uid, 'alerts'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    return onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => {
          const v = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            ...v,
            createdAt: v.createdAt?.toDate?.() ?? null,
            scheduledAt: v.scheduledAt?.toDate?.() ?? null,
          };
        });
        setState({ data, loading: false, error: null });
      },
      (error) => setState((s) => ({ ...s, loading: false, error })),
    );
  }, [uid]);
  return state;
}
