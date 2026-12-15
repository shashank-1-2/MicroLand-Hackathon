import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase.js';

/**
 * Live medications for a user (patient or linked caregiver), sorted by brand.
 * `active: false` lists stopped medicines (Past medicines).
 * @param {string|undefined} uid
 * @param {boolean} [active]
 */
export function useMedications(uid, active = true) {
  const [state, setState] = useState({ data: [], loading: true, error: null, fromCache: false });
  useEffect(() => {
    if (!uid) return undefined;
    const q = query(collection(db, 'users', uid, 'medications'), where('active', '==', active));
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) => {
        const data = snap.docs
          .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
          .sort((a, b) => a.brandName.localeCompare(b.brandName));
        setState({ data, loading: false, error: null, fromCache: snap.metadata.fromCache });
      },
      (error) => setState((s) => ({ ...s, loading: false, error })),
    );
  }, [uid, active]);
  return state;
}
