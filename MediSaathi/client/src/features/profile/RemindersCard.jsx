import { Clock, Volume2 } from 'lucide-react';
import { useDevice } from '../../store/device.js';
import { openReminderSettings, requestExactReminders } from '../../native/notifications.js';
import { turnOnReminders } from '../today/RemindersBanner.jsx';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Button } from '../../components/Button.jsx';
import { StatusChip } from '../../components/StatusChip.jsx';
import { Icon } from '../../components/Icon.jsx';

/** Profile (phone, patient): reminder status + "Make sure reminders ring" (PLAN §8.2.8). */
export function RemindersCard() {
  const t = useT();
  const { supported, permission, exact } = useDevice((s) => s.reminders);
  const refresh = useDevice((s) => s.refreshReminders);
  if (!supported) return null;
  const on = permission === 'granted';

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="ms-section-title">{t('reminders.title')}</h2>
        {on ? (
          <span className="ms-chip ms-chip--taken">
            <Icon name="bell" size={22} />
            {t('reminders.on')}
          </span>
        ) : (
          <StatusChip status="missed">{t('reminders.off')}</StatusChip>
        )}
      </div>
      {!on && (
        <Button
          size="lg"
          block
          variant="tonal"
          icon="bell"
          onClick={() => turnOnReminders().catch(() => {})}
        >
          {t('reminders.turnOn')}
        </Button>
      )}
      {on && !exact && (
        <div className="flex flex-col gap-2">
          <p className="inline-flex items-center gap-2 text-ink-muted">
            <Clock className="size-5 shrink-0" aria-hidden="true" />
            {t('reminders.exactOff')}
          </p>
          <Button
            variant="outlined"
            icon={Clock}
            onClick={() => requestExactReminders().then(refresh, () => {})}
          >
            {t('reminders.exactFix')}
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          block
          variant="outlined"
          icon={Volume2}
          onClick={() => openReminderSettings().catch(() => {})}
        >
          {t('reminders.ring')}
        </Button>
        <p className="text-ink-muted">{t('reminders.ringHint')}</p>
      </div>
    </Card>
  );
}
