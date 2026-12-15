import { useDevice } from '../../store/device.js';
import { openReminderSettings, requestReminderPermission } from '../../native/notifications.js';
import { useT } from '../../i18n/index.js';
import { Banner } from '../../components/Banner.jsx';
import { Button } from '../../components/Button.jsx';

/** Turn reminders on: ask first; if Android already said no, open the app's notification settings. */
export async function turnOnReminders() {
  const status = await requestReminderPermission();
  if (status.permission !== 'granted') await openReminderSettings();
  await useDevice.getState().refreshReminders();
}

/** Today: shown on the phone only while notifications are blocked (PLAN §8.2.1, §8.2.8). */
export function RemindersBanner() {
  const t = useT();
  const { supported, permission } = useDevice((s) => s.reminders);
  if (!supported || permission === 'granted') return null;
  return (
    <div className="flex flex-col gap-2">
      <Banner
        tone="reminders"
        title={t('reminders.off')}
        actionLabel={t('reminders.turnOn')}
        onAction={turnOnReminders}
      >
        {t('reminders.offBanner')}
      </Banner>
      <Button variant="tonal" icon="bell" onClick={() => openReminderSettings().catch(() => {})}>
        {t('reminders.ring')}
      </Button>
    </div>
  );
}
