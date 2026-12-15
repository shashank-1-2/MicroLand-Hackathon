import { create } from 'zustand';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase.js';
import { useUi } from './ui.js';
import { cancelAllReminders } from '../native/notifications.js';
import { unregisterPush } from '../native/push.js';

let unsubProfile = null;

/**
 * Session: Firebase user + live users/{uid} profile.
 * authReady: first onAuthStateChanged has fired. profileReady: first profile snapshot (or error) arrived.
 */
export const useSession = create((set, get) => ({
  user: null,
  profile: null,
  role: null,
  authReady: false,
  profileReady: false,
  profileError: null,

  init() {
    onAuthStateChanged(auth, (user) => {
      unsubProfile?.();
      unsubProfile = null;
      if (!user) {
        set({ user: null, profile: null, role: null, authReady: true, profileReady: true, profileError: null });
        return;
      }
      set({ user: { uid: user.uid, email: user.email }, authReady: true, profileReady: false, profileError: null });
      unsubProfile = onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => {
          const profile = snap.exists() ? snap.data() : null;
          const first = !get().profile && profile;
          set({ profile, role: profile?.role ?? null, profileReady: true, profileError: null });
          if (first) useUi.getState().applyFromProfile(profile);
        },
        (err) => set({ profileReady: true, profileError: err.code ?? 'unknown' })
      );
    });
  },
  /** Signs out. Reminders are cancelled and this phone's push token removed; a saved fingerprint login is kept (PLAN §8.3). */
  async logout() {
    await cancelAllReminders().catch(() => {});
    await unregisterPush(get().user?.uid).catch(() => {}); // before signOut: rules need the user
    await signOut(auth);
  },
}));

/** @param {string|null|undefined} role */
export const homeFor = (role) => (role === 'caregiver' ? '/c/dashboard' : '/p/today');
