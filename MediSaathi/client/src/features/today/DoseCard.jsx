import { UNDO_WINDOW_MINUTES } from '@ms/shared';
import { foodKey, time12 } from '../../lib/time.js';
import { useT } from '../../i18n/index.js';
import { Icon } from '../../components/Icon.jsx';
import { PillDot } from '../../components/PillDot.jsx';
import { Button } from '../../components/Button.jsx';
import { StatusChip } from '../../components/StatusChip.jsx';

/**
 * Display state of a dose (DESIGN.md §5 status vocabulary).
 * due: from 15 min before to 30 min after its time · late: still pending after that.
 * @returns {'due'|'upcoming'|'late'|'taken'|'missed'|'skipped'}
 */
export function doseState(dose, now) {
  if (dose.status !== 'pending') return dose.status;
  const mins = (now - dose.scheduledAt) / 60000;
  if (mins > 30) return 'late';
  if (mins >= -15) return 'due';
  return 'upcoming';
}

/**
 * DoseCard (DESIGN.md §5): time + chip, dot + name, one muted meta line; due cards get a
 * haldi "Take now" band; Taken (3fr) + Skip (2fr), both 64 dp; Undo for 5 min.
 * @param {{ dose: object, med?: object, now: Date, tz: string, readOnly?: boolean, onTaken?: Function, onSkip?: Function, onUndo?: Function }} props
 */
export function DoseCard({ dose, med, now, tz, readOnly = false, onTaken, onSkip, onUndo }) {
  const t = useT();
  const st = doseState(dose, now);
  const time = time12(dose.scheduledAt, tz);
  const actionable = !readOnly && ['due', 'upcoming', 'late', 'missed'].includes(st);
  const canUndo =
    !readOnly && st === 'taken' && dose.takenAt && now - dose.takenAt < UNDO_WINDOW_MINUTES * 60000;
  const per = med?.dosePerIntake ?? 1;
  const meta = [
    med?.strength,
    med?.generics?.join(' + '),
    t(per === 1 ? 'dose.tablet' : 'dose.tablets', { n: per }),
    med && t(foodKey(med.mealRelation)),
  ]
    .filter(Boolean)
    .join(' · ');
  const chip =
    st === 'taken' ? (
      <StatusChip status="taken">
        {t('dose.takenAt', { time: time12(dose.takenAt ?? now, tz) })}
      </StatusChip>
    ) : st === 'due' ? null : (
      <StatusChip status={st} />
    );

  return (
    <article
      className={`ms-dose ms-dose--${st}`}
      aria-label={`${dose.brandName}, ${time}, ${t(`status.${st}`)}`}
    >
      {st === 'due' && (
        <div className="ms-dose__band">
          <Icon name="bell" size={22} />
          <span>{t('dose.now')}</span>
        </div>
      )}
      <div className="ms-dose__body">
        <div className="ms-dose__head">
          <span className="ms-dose__time">{time}</span>
          {chip}
        </div>
        <h3 className="ms-dose__name">
          <PillDot color={med?.color} />
          <span>{dose.brandName}</span>
        </h3>
        {meta && <p className="ms-dose__meta">{meta}</p>}
      </div>
      {actionable && (
        <div className="ms-dose__actions">
          <Button
            variant="taken"
            size="lg"
            icon="check"
            onClick={() => onTaken(dose)}
            aria-label={t('dose.markAria', { brand: dose.brandName })}
          >
            {t('dose.taken')}
          </Button>
          <Button
            variant="outlined"
            size="lg"
            icon="skip"
            onClick={() => onSkip(dose)}
            aria-label={t('dose.skipAria', { brand: dose.brandName })}
          >
            {t('dose.skip')}
          </Button>
        </div>
      )}
      {canUndo && (
        <div className="ms-dose__undo">
          <Button variant="text" icon="undo" onClick={() => onUndo(dose)}>
            {t('dose.undo')}
          </Button>
        </div>
      )}
    </article>
  );
}
