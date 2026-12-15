import { useEffect, useMemo } from 'react';
import { DOSE_WINDOW_DAYS } from '@ms/shared';
import { isNative } from '../lib/platform.js';
import { requestReminderPermission, syncReminders } from '../native/notifications.js';
import { useDevice } from '../store/device.js';
import { useUi } from '../store/ui.js';
import { useDoseEvents } from './useDoseEvents.js';
import { useMedications } from './useMedications.js';

const DAY = 24 * 60 * 60 * 1000;
let asked = false;

/**
 * Keep phone reminders in step with the patient's doses (PLAN §8.2.2): runs on every dose or
 * medicine change (debounced 2 s), language change, resume and permission change. Native only.
 * The window starts a day back so reminders already shown for doses now taken get cleared.
 * @param {string} uid
 */
export function useReminderSync(uid) {
  const resumeTick = useDevice((s) => s.resumeTick);
  const permission = useDevice((s) => s.reminders.permission);
  const exact = useDevice((s) => s.reminders.exact);
  const language = useUi((s) => s.language);
  const dayKey = Math.floor(Date.now() / DAY); // new window each day (re-read on every render, e.g. resume)
  const range = useMemo(() => {
    const now = Date.now();
    return { from: new Date(now - DAY), to: new Date(now + (DOSE_WINDOW_DAYS + 1) * DAY) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);
  const { data: doses, loading } = useDoseEvents(isNative ? uid : undefined, range);
  const { data: meds, loading: medsLoading } = useMedications(isNative ? uid : undefined);

  // Ask for notification permission once per app start (PLAN §8.2.1); the Today banner covers a "no".
  useEffect(() => {
    if (!isNative || permission !== 'prompt' || asked) return;
    asked = true;
    requestReminderPermission()
      .then(() => useDevice.getState().refreshReminders())
      .catch(() => {});
  }, [permission]);

  useEffect(() => {
    if (!isNative || loading || medsLoading) return undefined;
    const timer = setTimeout(() => {
      const medById = new Map(meds.map((m) => [m.id, m]));
      syncReminders(uid, doses, medById).catch(() => {});
    }, 2000);
    return () => clearTimeout(timer);
  }, [uid, doses, meds, loading, medsLoading, language, resumeTick, permission, exact]);
}
