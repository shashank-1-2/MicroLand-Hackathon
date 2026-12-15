import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase.js';

/**
 * Live users/{uid} (a linked patient, for caregivers).
 * @param {string|undefined} uid
 */
export function useUserDoc(uid) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    if (!uid) return undefined;
    return onSnapshot(
      doc(db, 'users', uid),
      (snap) =>
        setState({
          data: snap.exists() ? { uid: snap.id, ...snap.data() } : null,
          loading: false,
          error: null,
        }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, [uid]);
  return state;
}
