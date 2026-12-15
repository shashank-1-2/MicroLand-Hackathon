import { useEffect } from 'react';
import { Link } from 'react-router';
import { UserRound } from 'lucide-react';
import { TZ_DEFAULT } from '@ms/shared';
import { useUserDoc } from '../../hooks/useUserDoc.js';
import { useMedications } from '../../hooks/useMedications.js';
import { useAlerts } from '../../hooks/useAlerts.js';
import { isLowStock } from '../../lib/caregiver.js';
import { time12 } from '../../lib/time.js';
import { useT } from '../../i18n/index.js';
import { Spinner } from '../../components/Spinner.jsx';
import { Icon } from '../../components/Icon.jsx';
import { StatusChip } from '../../components/StatusChip.jsx';
import { useNow, usePatientDoses } from './usePatientToday.js';

/**
 * Live summary of one linked patient. Reports { unread, attention, name } to the dashboard.
 * @param {{ uid: string, onSummary: (uid: string, s: { unread: number, attention: boolean, name: string }) => void, hidden?: boolean }} props
 */
export function PatientCard({ uid, onSummary, hidden = false }) {
  const t = useT();
  const { data: patient, loading } = useUserDoc(uid);
  const tz = patient?.timezone ?? TZ_DEFAULT;
  const { now, today } = useNow(tz);
  const { data: doses } = usePatientDoses(uid, today, tz);
  const { data: meds } = useMedications(uid);
  const { data: alerts } = useAlerts(uid);

  const unread = alerts.filter((a) => !a.acknowledged).length;
  const low = meds.filter(isLowStock).length;
  const name = patient?.name ?? '';
  useEffect(() => {
    onSummary(uid, { unread, attention: unread > 0 || low > 0, name });
  }, [uid, unread, low, name, onSummary]);

  if (hidden) return null;
  if (loading) return <Spinner />;
  if (!patient) return null;

  const due = doses.filter((d) => d.scheduledAt <= now || d.status !== 'pending');
  const taken = doses.filter((d) => d.status === 'taken').length;
  const next = doses.find((d) => d.status === 'pending' && d.scheduledAt > now);

  return (
    <li>
      <Link
        to={`/c/patients/${uid}`}
        className={`flex flex-col gap-3 rounded-lg p-4 no-underline ${unread ? 'border-3 border-missed bg-missed-soft text-on-missed-soft' : 'border-2 border-outline-soft bg-surface hover:bg-surface-2'}`}
      >
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-on-primary-soft">
            <UserRound className="size-7" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-title font-bold">{name}</p>
            {patient.age ? <p className="opacity-90">{t('cg.age', { n: patient.age })}</p> : null}
          </div>
          <Icon name="chevron" />
        </div>
        <p className="text-body-lg font-semibold">
          {due.length ? t('cg.takenOf', { taken, total: due.length }) : t('cg.nothingDue')}
        </p>
        {next && (
          <p className="inline-flex items-center gap-2">
            <Icon name="clock" size={24} />
            {t('cg.next', { brand: next.brandName, time: time12(next.scheduledAt, tz) })}
          </p>
        )}
        {(unread > 0 || low > 0) && (
          <div className="flex flex-wrap gap-2">
            {unread > 0 && (
              <StatusChip status="missed">
                {t(unread === 1 ? 'cg.alert' : 'cg.alerts', { n: unread })}
              </StatusChip>
            )}
            {low > 0 && <StatusChip status="low">{t('cg.lowStock', { n: low })}</StatusChip>}
          </div>
        )}
      </Link>
    </li>
  );
}
