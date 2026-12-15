import { CheckCheck, Package, ShieldAlert } from 'lucide-react';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { acknowledgeAlert, alertText } from '../../lib/caregiver.js';
import { longDate, time12 } from '../../lib/time.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Icon } from '../../components/Icon.jsx';

const TYPE = {
  missed: { glyph: <Icon name="x" />, tone: 'missed', key: 'alert.type.missed' },
  refill: {
    glyph: <Package className="size-7" aria-hidden="true" />,
    tone: 'caution',
    key: 'alert.type.refill',
  },
  interaction: {
    glyph: <ShieldAlert className="size-7" aria-hidden="true" />,
    tone: 'caution',
    key: 'alert.type.interaction',
  },
};
const TONE = {
  missed: 'border-3 border-missed bg-missed-soft text-on-missed-soft',
  caution: 'border-3 border-caution bg-caution-soft text-on-caution-soft',
};

/**
 * Alerts newest first, each with Acknowledge.
 * @param {{ patientUid: string, alerts: object[], tz: string }} props
 */
export function AlertList({ patientUid, alerts, tz }) {
  const t = useT();
  const me = useSession((s) => s.user.uid);
  const language = useUi((s) => s.language);
  const toast = useUi((s) => s.toast);

  if (!alerts.length)
    return (
      <EmptyState icon={CheckCheck} title={t('alert.emptyTitle')} text={t('alert.emptyText')} />
    );

  const ack = (a) =>
    acknowledgeAlert(patientUid, a.id, me).catch(() => toast(t('errors.save'), 'error'));

  return (
    <ul className="flex flex-col gap-3">
      {alerts.map((a) => {
        const { glyph, tone, key } = TYPE[a.type] ?? {
          glyph: <Icon name="alert" />,
          tone: 'caution',
          key: 'alert.type.other',
        };
        return (
          <li
            key={a.id}
            className={`rounded-lg p-4 ${a.acknowledged ? 'border-2 border-outline-soft bg-surface' : TONE[tone]}`}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0">{glyph}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{t(key)}</p>
                <p className="text-body-lg">{alertText(a, t, tz)}</p>
                {a.createdAt && (
                  <p className="opacity-90">
                    {longDate(a.createdAt, tz, language)} · {time12(a.createdAt, tz)}
                  </p>
                )}
              </div>
            </div>
            {a.acknowledged ? (
              <p className="mt-2">
                <span className="ms-chip ms-chip--skipped">
                  <Icon name="check" size={22} />
                  {t('alert.acked')}
                </span>
              </p>
            ) : (
              <Button className="mt-3" variant="tonal" icon="check" onClick={() => ack(a)}>
                {t('alert.ack')}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
