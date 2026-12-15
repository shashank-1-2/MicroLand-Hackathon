import { LocalNotifications } from '@capacitor/local-notifications';
import { registerPlugin } from '@capacitor/core';
import { MAX_SCHEDULED_NOTIFICATIONS, notificationId } from '@ms/shared';
import { isNative } from '../lib/platform.js';
import { foodKey } from '../lib/time.js';
import { t } from '../i18n/index.js';

/** Tiny in-app plugin (MainActivity) that opens the channel / app notification settings. */
const ReminderSettings = registerPlugin('ReminderSettings');

export const DOSE_CHANNEL = 'dose';
const DOSE_ACTIONS = 'DOSE';
/** Marks notifications this module owns, so the diff never cancels anything else (snooze, refill). */
const KIND = 'dose-reminder';

let setupDone = false;

/** Create the high-importance reminder channel and the Taken action (idempotent, PLAN §8.2.1). */
export async function setupReminders() {
  if (!isNative || setupDone) return;
  await LocalNotifications.createChannel({
    id: DOSE_CHANNEL,
    name: t('reminder.channel'),
    description: t('reminder.channelDesc'),
    importance: 5,
    visibility: 1,
    vibration: true,
    lights: true,
  });
  await LocalNotifications.registerActionTypes({
    types: [{ id: DOSE_ACTIONS, actions: [{ id: 'taken', title: t('reminder.taken'), foreground: true }] }],
  });
  setupDone = true;
}

/**
 * @typedef {{ supported: boolean, permission: 'granted'|'denied'|'prompt', exact: boolean }} ReminderStatus
 * @returns {Promise<ReminderStatus>}
 */
export async function getReminderStatus() {
  if (!isNative) return { supported: false, permission: 'granted', exact: true };
  const { display } = await LocalNotifications.checkPermissions();
  let exact = true;
  try {
    exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  } catch {
    /* below Android 12: always exact */
  }
  const permission = display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  return { supported: true, permission, exact };
}

/** Ask for notification permission (Android 13+). Returns the new status. */
export async function requestReminderPermission() {
  if (!isNative) return getReminderStatus();
  await LocalNotifications.requestPermissions();
  return getReminderStatus();
}

/** Opens Android's "Alarms & reminders" screen for this app. */
export async function requestExactReminders() {
  if (!isNative) return;
  await LocalNotifications.changeExactNotificationSetting();
}

/**
 * Open the reminder channel's settings (sound, Override Do Not Disturb), falling back to the
 * app's notification settings (PLAN §8.2.8). No-op on web.
 */
export async function openReminderSettings() {
  if (!isNative) return;
  await setupReminders().catch(() => {});
  await ReminderSettings.open({ channelId: DOSE_CHANNEL });
}

/**
 * Build the wanted reminder list: one per pending future dose, soonest first, capped.
 * @param {{ id: string, medId: string, brandName: string, scheduledAt: Date, status: string }[]} doses
 * @param {Map<string, object>} medById
 * @param {string} uid
 * @param {boolean} exact
 */
function buildReminders(doses, medById, uid, exact) {
  const now = Date.now();
  return doses
    .filter((d) => d.status === 'pending' && d.scheduledAt?.getTime() > now + 5000)
    .sort((a, b) => a.scheduledAt - b.scheduledAt)
    .slice(0, MAX_SCHEDULED_NOTIFICATIONS)
    .map((d) => {
      const med = medById.get(d.medId);
      const per = med?.dosePerIntake ?? 1;
      return {
        id: notificationId(d.id),
        title: t('reminder.title', { brand: d.brandName }),
        body: `${t(per === 1 ? 'dose.tablet' : 'dose.tablets', { n: per })} · ${t(foodKey(med?.mealRelation))}`,
        schedule: { at: d.scheduledAt, allowWhileIdle: true },
        channelId: DOSE_CHANNEL,
        actionTypeId: DOSE_ACTIONS,
        smallIcon: 'ic_stat_pill',
        // Without exact-alarm access the plugin would open a settings screen on every schedule().
        isExactNotification: exact,
        extra: { kind: KIND, doseEventId: d.id, medId: d.medId, uid },
      };
    });
}

let syncing = Promise.resolve();

/**
 * Make the OS schedule match the pending doses (PLAN §8.2.2): diff against getPending,
 * cancel only our own stale reminders, schedule missing or changed ones. Serialised.
 * @param {string} uid
 * @param {object[]} doses next-7-day dose events
 * @param {Map<string, object>} medById
 */
export function syncReminders(uid, doses, medById) {
  if (!isNative) return Promise.resolve({ scheduled: 0, cancelled: 0 });
  syncing = syncing.catch(() => {}).then(() => doSync(uid, doses, medById));
  return syncing;
}

async function doSync(uid, doses, medById) {
  const status = await getReminderStatus();
  if (status.permission !== 'granted') return { scheduled: 0, cancelled: 0, off: true };
  await setupReminders();
  const wanted = buildReminders(doses, medById, uid, status.exact);
  const wantedById = new Map(wanted.map((n) => [n.id, n]));
  const { notifications: pending } = await LocalNotifications.getPending();
  const ours = pending.filter((p) => p.extra?.kind === KIND);
  const sameText = (p, w) => p.title === w.title && p.body === w.body && p.extra?.uid === w.extra.uid;

  const cancel = ours.filter((p) => !wantedById.has(p.id) || !sameText(p, wantedById.get(p.id)));
  const keep = new Set(ours.filter((p) => !cancel.includes(p)).map((p) => p.id));
  const add = wanted.filter((w) => !keep.has(w.id));

  if (cancel.length) await LocalNotifications.cancel({ notifications: cancel.map((p) => ({ id: p.id })) });
  if (add.length) await LocalNotifications.schedule({ notifications: add });
  // A reminder already in the tray for a dose that is now taken/skipped: clear it.
  const doneIds = doses.filter((d) => d.status !== 'pending').map((d) => notificationId(d.id));
  if (doneIds.length) await LocalNotifications.removeDeliveredNotificationsById({ ids: doneIds }).catch(() => {});
  return { scheduled: add.length, cancelled: cancel.length };
}

/** Cancel every reminder this app scheduled and clear shown ones (logout). */
export async function cancelAllReminders() {
  if (!isNative) return;
  await syncing.catch(() => {});
  const { notifications: pending } = await LocalNotifications.getPending();
  const ours = pending.filter((p) => p.extra?.kind === KIND);
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((p) => ({ id: p.id })) });
  await LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
}

/**
 * Listen for taps on reminders. `taken` = the Taken button, `tap` = the body.
 * @param {(e: { actionId: string, doseEventId: string, medId: string, uid: string }) => void} handler
 */
export function onReminderAction(handler) {
  if (!isNative) return;
  void LocalNotifications.addListener('localNotificationActionPerformed', ({ actionId, notification }) => {
    const extra = notification?.extra;
    if (extra?.kind !== KIND) {
      console.info(`[reminder] ignored action=${actionId} hasNotification=${!!notification} kind=${extra?.kind}`);
      return;
    }
    handler({ actionId, doseEventId: extra.doseEventId, medId: extra.medId, uid: extra.uid });
  });
}
