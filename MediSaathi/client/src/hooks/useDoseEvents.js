import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase.js';

/**
 * Live dose events in [from, to), ordered by time.
 * @param {string|undefined} uid
 * @param {{ from: Date, to: Date }} range
 */
export function useDoseEvents(uid, { from, to }) {
  const [state, setState] = useState({ data: [], loading: true, error: null, fromCache: false });
  const fromMs = from.getTime();
  const toMs = to.getTime();
  useEffect(() => {
    if (!uid) return undefined;
    const q = query(
      collection(db, 'users', uid, 'doseEvents'),
      where('scheduledAt', '>=', new Date(fromMs)),
      where('scheduledAt', '<', new Date(toMs)),
      orderBy('scheduledAt'),
    );
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const data = snap.docs.map((d) => {
          const v = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            ...v,
            scheduledAt: v.scheduledAt?.toDate(),
            takenAt: v.takenAt?.toDate?.() ?? null,
          };
        });
        setState({ data, loading: false, error: null, fromCache: snap.metadata.fromCache });
      },
      (error) => setState((s) => ({ ...s, loading: false, error })),
    );
  }, [uid, fromMs, toMs]);
  return state;
}
