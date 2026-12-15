import { addDaysToDateStr, localDateStr } from '@ms/shared';
import { formatInTimeZone } from 'date-fns-tz';
import { hi as hiLocale } from 'date-fns/locale';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { Icon } from '../../components/Icon.jsx';

const PARTS = [
  { key: 'taken', cls: 'bg-taken text-on-taken', icon: 'check', label: 'history.taken' },
  { key: 'missed', cls: 'bg-missed text-on-missed', icon: 'x', label: 'history.missed' },
  { key: 'skipped', cls: 'bg-skipped text-paper', icon: 'skip', label: 'history.skipped' },
];

/**
 * 7-day stacked bars of taken / missed / skipped, with numbers (never colour alone).
 * @param {{ doses: object[], today: string, tz: string }} props
 */
export function AdherenceBars({ doses, today, tz }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const days = Array.from({ length: 7 }, (_, i) => addDaysToDateStr(today, i - 6)).map((date) => {
    const list = doses.filter((d) => localDateStr(d.scheduledAt, tz) === date);
    const c = { taken: 0, missed: 0, skipped: 0 };
    for (const d of list) if (c[d.status] !== undefined) c[d.status]++;
    return { date, ...c, total: c.taken + c.missed + c.skipped };
  });
  const max = Math.max(1, ...days.map((d) => d.total));
  const done = days.reduce((s, d) => s + d.total, 0);
  const taken = days.reduce((s, d) => s + d.taken, 0);
  const pct = done ? Math.round((taken / done) * 100) : null;
  const dayLabel = (date) =>
    formatInTimeZone(
      new Date(`${date}T12:00:00Z`),
      'UTC',
      'EEE',
      language === 'hi' ? { locale: hiLocale } : undefined,
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-lg font-semibold">
        {pct === null ? t('history.noData') : t('history.adherence', { pct, taken, total: done })}
      </p>
      <div className="flex h-48 items-end gap-1" role="img" aria-label={t('history.chartAria')}>
        {days.map((d) => (
          <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="ms-chart-label font-semibold">
              {d.total ? `${d.taken}/${d.total}` : '–'}
            </span>
            <div
              className="flex w-full max-w-12 flex-col-reverse gap-0.5 overflow-hidden rounded-sm"
              style={{ height: `${(d.total / max) * 75}%` }}
            >
              {PARTS.map(
                (p) =>
                  d[p.key] > 0 && <div key={p.key} className={p.cls} style={{ flex: d[p.key] }} />,
              )}
            </div>
            <span className="ms-chart-label text-ink-muted">{dayLabel(d.date)}</span>
          </div>
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-label font-semibold">
        {PARTS.map(({ key, cls, icon, label }) => (
          <li key={key} className="inline-flex items-center gap-2">
            <span className={`inline-flex size-7 items-center justify-center rounded-sm ${cls}`}>
              <Icon name={icon} size={18} />
            </span>
            {t(label)}: {days.reduce((s, d) => s + d[key], 0)}
          </li>
        ))}
      </ul>
    </div>
  );
}
