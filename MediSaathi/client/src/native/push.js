import { PushNotifications } from '@capacitor/push-notifications';
import { arrayRemove, arrayUnion, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.js';
import { isNative } from '../lib/platform.js';
import { t } from '../i18n/index.js';
import { getPref, setPref } from './prefs.js';

/** Channel the server targets for caregiver alerts (android.notification.channelId, PLAN §8.4). */
const ALERTS_CHANNEL = 'alerts';

let listenersAdded = false;
/** uid the current token belongs to (set on registration). */
let registeredUid = null;

/**
 * @param {{
 *   onOpen: (data: Record<string, string>) => void,
 *   onForeground: (title: string, body: string) => void,
 * }} handlers onOpen: a push was tapped; onForeground: a push arrived while the app is open
 */
function addListeners({ onOpen, onForeground }) {
  if (listenersAdded) return;
  listenersAdded = true;
  void PushNotifications.addListener('registration', async ({ value }) => {
    const uid = registeredUid;
    if (!uid || !value) return;
    const previous = await getPref('fcmToken', null);
    await setPref('fcmToken', value);
    const ref = doc(db, 'users', uid);
    // Not awaited by anyone: queued offline, synced later.
    updateDoc(ref, { fcmTokens: arrayUnion(value) }).catch(() => {});
    if (previous && previous !== value) updateDoc(ref, { fcmTokens: arrayRemove(previous) }).catch(() => {});
  });
  void PushNotifications.addListener('registrationError', () => {
    /* no Google Play services / no network: push just stays off */
  });
  void PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    onOpen(notification?.data ?? {});
  });
  void PushNotifications.addListener('pushNotificationReceived', ({ title, body }) => {
    if (title || body) onForeground(title ?? '', body ?? '');
  });
}

/**
 * After login on the phone: permission → register → token saved to users/{uid}.fcmTokens.
 * Called on every start too, so a refreshed token replaces the old one. No-op on web.
 * @param {string} uid
 * @param {Parameters<typeof addListeners>[0]} handlers
 */
export async function registerPush(uid, handlers) {
  if (!isNative) return;
  addListeners(handlers);
  registeredUid = uid;
  await PushNotifications.createChannel({
    id: ALERTS_CHANNEL,
    name: t('push.channel'),
    description: t('push.channelDesc'),
    importance: 5,
    visibility: 1,
    vibration: true,
    lights: true,
  }).catch(() => {});
  let { receive } = await PushNotifications.checkPermissions();
  if (receive === 'prompt' || receive === 'prompt-with-rationale') ({ receive } = await PushNotifications.requestPermissions());
  if (receive !== 'granted') return;
  await PushNotifications.register();
}

/**
 * Before signOut: remove this phone's token from the user doc so pushes stop (PLAN §8.4).
 * @param {string} uid
 */
export async function unregisterPush(uid) {
  if (!isNative) return;
  const token = await getPref('fcmToken', null);
  registeredUid = null;
  if (token && uid) {
    // Short wait: online this lands before signOut; offline it stays queued for this user.
    await Promise.race([updateDoc(doc(db, 'users', uid), { fcmTokens: arrayRemove(token) }), new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
  }
  await setPref('fcmToken', null);
  await PushNotifications.removeAllDeliveredNotifications().catch(() => {});
}
