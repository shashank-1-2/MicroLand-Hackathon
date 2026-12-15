import { BiometryType, NativeBiometric } from '@capgo/capacitor-native-biometric';
import { isNative } from '../lib/platform.js';
import { t } from '../i18n/index.js';

/** Keystore entry name for the saved login (PLAN §8.3). */
const SERVER = 'medisaathi';

/** True when the phone has a fingerprint/face (or screen lock) the app can use. Always false on web. */
export async function isBiometricAvailable() {
  if (!isNative) return false;
  try {
    return (await NativeBiometric.isAvailable({ useFallback: true })).isAvailable;
  } catch {
    return false;
  }
}

/**
 * Show the system fingerprint prompt. Resolves true on success, false if cancelled or failed.
 * @param {string} reasonKey i18n key for the prompt text
 * @param {{ allowPin?: boolean }} [opts] allowPin also accepts the phone's PIN/pattern (no Cancel button on Android)
 */
export async function verify(reasonKey, { allowPin = false } = {}) {
  if (!isNative) return true;
  try {
    await NativeBiometric.verifyIdentity({
      title: t('app.name'),
      reason: t(reasonKey),
      subtitle: t(reasonKey),
      negativeButtonText: t('common.cancel'),
      maxAttempts: 5,
      ...(allowPin
        ? {
            allowedBiometryTypes: [BiometryType.FINGERPRINT, BiometryType.FACE_AUTHENTICATION, BiometryType.DEVICE_CREDENTIAL],
            useFallback: true,
          }
        : {}),
    });
    return true;
  } catch {
    return false;
  }
}

/** Whether a fingerprint login is saved on this phone. */
export async function hasSavedLogin() {
  if (!isNative) return false;
  try {
    return (await NativeBiometric.isCredentialsSaved({ server: SERVER })).isSaved;
  } catch {
    return false;
  }
}

/**
 * Fingerprint, then keep email + password in the Android Keystore.
 * Trade-off (said to judges): production would store a revocable token instead.
 * @returns {Promise<boolean>}
 */
export async function saveLogin(email, password) {
  if (!isNative) return false;
  if (!(await verify('bio.reasonEnable'))) return false;
  await NativeBiometric.setCredentials({ username: email, password, server: SERVER });
  return true;
}

/**
 * Fingerprint, then read the saved login. Null if cancelled or nothing is saved.
 * @returns {Promise<{ email: string, password: string } | null>}
 */
export async function readSavedLogin() {
  if (!isNative) return null;
  if (!(await verify('bio.reasonLogin'))) return null;
  try {
    const { username, password } = await NativeBiometric.getCredentials({ server: SERVER });
    return username && password ? { email: username, password } : null;
  } catch {
    return null;
  }
}

/** Remove the saved login (lock turned off, or the saved password stopped working). */
export async function forgetLogin() {
  if (!isNative) return;
  await NativeBiometric.deleteCredentials({ server: SERVER }).catch(() => {});
}
