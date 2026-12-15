import { create } from 'zustand';
import { getPref, setPref } from '../native/prefs.js';
import { isNative } from '../lib/platform.js';
import { forgetLogin, hasSavedLogin, isBiometricAvailable, verify } from '../native/biometric.js';
import { getReminderStatus } from '../native/notifications.js';

/**
 * Phone-only state: fingerprint lock, the "use fingerprint next time?" offer, reminder permission.
 * On web everything stays off and `ready` is true at once.
 */
export const useDevice = create((set, get) => ({
  /** prefs + biometrics loaded */
  ready: !isNative,
  bioAvailable: false,
  /** fingerprint lock on (pref `biometricEnabled`) */
  lockEnabled: false,
  /** a fingerprint login is saved in the Keystore */
  savedLogin: false,
  /** the email the saved login belongs to (pref `bioEmail`) */
  savedEmail: null,
  /** app content hidden behind the lock screen; true until the first decision on native */
  locked: isNative,
  /** @type {{ email: string, password: string } | null} held in memory only, right after a password login */
  offer: null,
  /** @type {import('../native/notifications.js').ReminderStatus} */
  reminders: { supported: false, permission: 'granted', exact: true },
  /** bumps on every resume so hooks can re-sync */
  resumeTick: 0,

  async init() {
    if (!isNative) return;
    const [lockEnabled, savedEmail, bioAvailable, savedLogin] = await Promise.all([
      getPref('biometricEnabled', false),
      getPref('bioEmail', null),
      isBiometricAvailable(),
      hasSavedLogin(),
    ]);
    set({ lockEnabled: lockEnabled && bioAvailable, savedEmail, bioAvailable, savedLogin, ready: true });
    get().refreshReminders();
  },
  async refreshReminders() {
    try {
      set({ reminders: await getReminderStatus() });
    } catch {
      /* plugin unavailable */
    }
  },
  setLockEnabled(on) {
    set({ lockEnabled: on });
    setPref('biometricEnabled', on);
  },
  /** After saveLogin(): remember whose login it is and turn the lock on. */
  loginSaved(email) {
    set({ savedLogin: true, savedEmail: email, offer: null });
    setPref('bioEmail', email);
    get().setLockEnabled(true);
  },
  /** Lock off or saved password stale: drop the Keystore entry. */
  async dropLogin() {
    await forgetLogin();
    set({ savedLogin: false, savedEmail: null });
    setPref('bioEmail', null);
  },
  offerLogin(email, password) {
    set({ offer: { email, password } });
  },
  clearOffer() {
    set({ offer: null });
  },
  lock() {
    if (get().lockEnabled) set({ locked: true });
  },
  unlock() {
    set({ locked: false });
  },
  resumed() {
    set({ resumeTick: get().resumeTick + 1 });
    get().refreshReminders();
  },
}));

/**
 * Ask for the fingerprint (or phone PIN) before a sensitive action when the lock is on
 * (PLAN §8.3: delete, approve, lock off). Resolves true to go ahead.
 * @param {string} reasonKey i18n key
 */
export async function requireUnlock(reasonKey) {
  if (!isNative || !useDevice.getState().lockEnabled) return true;
  return verify(reasonKey, { allowPin: true });
}
