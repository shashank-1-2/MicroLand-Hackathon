import { App } from '@capacitor/app';
import { isNative } from '../lib/platform.js';
import { markDoseFromReminder } from '../lib/meds.js';
import { homeFor, useSession } from '../store/session.js';
import { useDevice } from '../store/device.js';
import { useUi } from '../store/ui.js';
import { t } from '../i18n/index.js';
import { router } from '../app/routes.jsx';
import { onReminderAction, setupReminders } from './notifications.js';
import { registerPush } from './push.js';
import { initBackButton } from './back.js';

/** Lock again after this long in the background (PLAN §0). */
const LOCK_AFTER_MS = 2 * 60 * 1000;

/** Resolves once `uid` is the signed-in user (cold start from a notification); false on timeout/other user. */
function whenSignedIn(uid, timeoutMs = 20_000) {
  const ok = (s) => s.authReady && s.user?.uid === uid;
  const other = (s) => s.authReady && s.user && s.user.uid !== uid;
  return new Promise((resolve) => {
    const s0 = useSession.getState();
    if (ok(s0)) return resolve(true);
    if (other(s0)) return resolve(false);
    const timer = setTimeout(() => {
      unsub();
      resolve(false);
    }, timeoutMs);
    const unsub = useSession.subscribe((s) => {
      if (!ok(s) && !other(s)) return;
      clearTimeout(timer);
      unsub();
      resolve(ok(s));
    });
  });
}

async function handleReminderAction({ actionId, doseEventId, medId, uid }) {
  // Diagnostics without PHI (ids and outcomes only), visible in `adb logcat` as Capacitor/Console.
  console.info(`[reminder] action=${actionId}`);
  router.navigate('/p/today');
  if (actionId !== 'taken') return;
  const signedIn = await whenSignedIn(uid);
  console.info(`[reminder] signedIn=${signedIn}`);
  if (!signedIn) return;
  try {
    const r = await markDoseFromReminder(uid, doseEventId, medId);
    console.info(`[reminder] result=${r ? (r.already ? 'already' : 'marked') : 'missing'}`);
    if (r?.dose && !r.already) useUi.getState().toast(t('today.takenToast', { brand: r.dose.brandName }), 'success');
    if (r?.refill) useUi.getState().toast(t('today.refillToast', { brand: r.dose.brandName }), 'info');
  } catch (err) {
    console.info(`[reminder] error=${err?.code ?? err?.message}`);
    useUi.getState().toast(t('errors.save'), 'error');
  }
}

/** First lock decision once prefs and auth are both known: lock only a restored session. */
function decideInitialLock() {
  let done = false;
  const unsubs = [];
  const decide = () => {
    if (done) return;
    const { authReady, user } = useSession.getState();
    const dev = useDevice.getState();
    if (!authReady || !dev.ready) return;
    done = true; // before setting state: lock()/unlock() notify the listeners below again
    unsubs.forEach((u) => u());
    if (user && dev.lockEnabled) dev.lock();
    else dev.unlock();
  };
  unsubs.push(useSession.subscribe(decide), useDevice.subscribe(decide));
  decide();
}

/** Native startup (PLAN §8.2.1): channel, listeners, app lock. No-op on web. */
export function initNative() {
  if (!isNative) return;
  initBackButton();
  onReminderAction(handleReminderAction);
  setupReminders().catch(() => {});
  useDevice
    .getState()
    .init()
    .finally(decideInitialLock);

  let backgroundAt = null;
  void App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) {
      backgroundAt = Date.now();
      return;
    }
    const away = backgroundAt ? Date.now() - backgroundAt : 0;
    backgroundAt = null;
    if (away > LOCK_AFTER_MS && useSession.getState().user) useDevice.getState().lock();
    useDevice.getState().resumed();
  });

  // Signing out clears the lock and any pending offer.
  useSession.subscribe((s, prev) => {
    if (prev.user && !s.user) useDevice.setState({ locked: false, offer: null });
  });

  // Push (PLAN §8.4): register once per signed-in account, after the profile (role) is known.
  let pushUid = null;
  const pushHandlers = {
    onOpen: (data) => {
      const { role } = useSession.getState();
      router.navigate(role === 'caregiver' && data.patientUid ? `/c/patients/${data.patientUid}` : homeFor(role));
    },
    onForeground: (title, body) => useUi.getState().toast(body || title, 'info'),
  };
  useSession.subscribe((s) => {
    const uid = s.user && s.profile ? s.user.uid : null;
    if (uid === pushUid) return;
    pushUid = uid;
    if (uid) registerPush(uid, pushHandlers).catch(() => {});
  });
}
