import { t } from '../i18n/index.js';

const KEYS = {
  'auth/invalid-credential': 'auth.err.invalid',
  'auth/wrong-password': 'auth.err.invalid',
  'auth/user-not-found': 'auth.err.invalid',
  'auth/invalid-email': 'auth.err.email',
  'auth/email-already-in-use': 'auth.err.inUse',
  'auth/weak-password': 'auth.err.weak',
  'auth/too-many-requests': 'auth.err.tooMany',
  'auth/network-request-failed': 'auth.err.network',
  'permission-denied': 'auth.err.profile',
};

/** Map a Firebase error to a short message in the current language. */
export function authMessage(err) {
  return t(KEYS[err?.code] ?? 'errors.generic');
}
