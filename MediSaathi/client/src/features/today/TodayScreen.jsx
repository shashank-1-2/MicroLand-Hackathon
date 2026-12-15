import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { TZ_DEFAULT, localDateStr, localDayRange, slotOf } from '@ms/shared';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { useMedications } from '../../hooks/useMedications.js';
import { useDoseEvents } from '../../hooks/useDoseEvents.js';
import { markDose, skipDose, undoDose } from '../../lib/meds.js';
import { greetingKey, localHHmm, longDate } from '../../lib/time.js';
import { confirmBuzz } from '../../native/haptics.js';
import { useT } from '../../i18n/index.js';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Button } from '../../components/Button.jsx';
import { Icon, icon } from '../../components/Icon.jsx';
import { ProgressRing } from './ProgressRing.jsx';
import { DoseCard, doseState } from './DoseCard.jsx';
import { SkipSheet } from './SkipSheet.jsx';
import { RemindersBanner } from './RemindersBanner.jsx';

const SLOTS = [
  ['morning', 'sunrise'],
  ['afternoon', 'sun'],
  ['evening', 'sunset'],
  ['night', 'moon'],
];
const MicIcon = icon('mic');
const SunIcon = icon('sun');

/** Patient home (DESIGN.md §6): greeting + ring, doses due now first, then the day by time of day. */
export function TodayScreen() {
  const navigate = useNavigate();
  const t = useT();
  const language = useUi((s) => s.language);
  const user = useSession((s) => s.user);
  const profile = useSession((s) => s.profile);
  const toast = useUi((s) => s.toast);
  const tz = profile.timezone ?? TZ_DEFAULT;

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const today = localDateStr(now, tz);
  const [from, to] = useMemo(() => localDayRange(today, tz), [today, tz]);

  const { data: meds, loading: medsLoading } = useMedications(user.uid);
  const { data: doses, loading, fromCache } = useDoseEvents(user.uid, { from, to });
  const medById = useMemo(() => new Map(meds.map((m) => [m.id, m])), [meds]);
  const [skipping, setSkipping] = useState(null);
  const dosesRef = useRef(doses);
  dosesRef.current = doses;

  const dueSoFar = doses.filter((d) => d.scheduledAt <= now || d.status !== 'pending');
  const taken = doses.filter((d) => d.status === 'taken').length;
  const isNow = (d) => ['due', 'late'].includes(doseState(d, now));
  const nowList = doses.filter(isNow);
  const groups = SLOTS.map(([key, ic]) => ({
    key,
    ic,
    list: doses.filter((d) => !isNow(d) && slotOf(localHHmm(d.scheduledAt, tz)) === key),
  })).filter((g) => g.list.length);

  const fail = () => toast(t('errors.save'), 'error');
  function onUndo(dose) {
    undoDose(user.uid, dose, medById.get(dose.medId)).catch(fail);
  }
  function onTaken(dose) {
    const med = medById.get(dose.medId);
    const { refill, done } = markDose(user.uid, dose, med);
    confirmBuzz();
    done.catch(fail);
    toast(t('today.takenToast', { brand: dose.brandName }), 'success', {
      label: t('dose.undo'),
      icon: 'undo',
      // Only if it is still taken (the card's own Undo may have run already).
      onClick: () => {
        const latest = dosesRef.current.find((d) => d.id === dose.id);
        if (latest?.status === 'taken') onUndo(latest);
      },
    });
    if (refill) toast(t('today.refillToast', { brand: med.brandName }), 'info');
  }
  function onSkip(reason) {
    skipDose(user.uid, skipping, reason).catch(fail);
    setSkipping(null);
  }

  const card = (d) => (
    <DoseCard
      key={d.id}
      dose={d}
      med={medById.get(d.medId)}
      now={now}
      tz={tz}
      onTaken={onTaken}
      onSkip={setSkipping}
      onUndo={onUndo}
    />
  );

  return (
    <div className="flex flex-col gap-3 pt-2">
      <RemindersBanner />

      <header className="ms-hello">
        <div className="min-w-0">
          <h1 className="ms-hello__greet">
            {t('today.greeting', {
              greet: t(greetingKey(now, tz)),
              name: profile.name?.split(' ')[0] ?? '',
            })}
          </h1>
          <p className="ms-hello__date">{longDate(now, tz, language)}</p>
          {fromCache && (
            <p className="mt-1 inline-flex items-center gap-1 text-label text-ink-muted">
              <Icon name="wifiOff" size={22} />
              {t('common.savedData')}
            </p>
          )}
        </div>
        {dueSoFar.length > 0 && <ProgressRing done={taken} total={dueSoFar.length} />}
      </header>

      {loading || medsLoading ? (
        <Spinner label={t('today.loading')} className="py-6" />
      ) : meds.length === 0 ? (
        <EmptyState
          icon={MicIcon}
          title={t('today.emptyTitle')}
          text={t('today.emptyText')}
          action={
            <Button icon="plus" size="lg" block onClick={() => navigate('/p/meds/new')}>
              {t('today.add')}
            </Button>
          }
        />
      ) : doses.length === 0 ? (
        <EmptyState icon={SunIcon} title={t('today.doneTitle')} text={t('today.doneText')} />
      ) : (
        <>
          {nowList.length > 0 && (
            <section className="flex flex-col gap-3" aria-label={t('today.nowTitle')}>
              <h2 className="ms-group">
                <Icon name="bell" />
                {t('today.nowTitle')}
              </h2>
              {nowList.map(card)}
            </section>
          )}
          {groups.map(({ key, ic, list }) => (
            <section key={key} className="flex flex-col gap-3">
              <h2 className="ms-group">
                <Icon name={ic} />
                {t(`today.slot.${key}`)}
              </h2>
              {list.map(card)}
            </section>
          ))}
        </>
      )}

      <SkipSheet dose={skipping} onPick={onSkip} onClose={() => setSkipping(null)} />
    </div>
  );
}
