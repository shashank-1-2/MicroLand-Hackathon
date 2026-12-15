import { useState } from 'react';
import { SkipForward, XCircle } from 'lucide-react';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { longDate, time12 } from '../../lib/time.js';
import { FilterChips } from '../../components/FilterChips.jsx';
import { StatusChip } from '../../components/StatusChip.jsx';

const SKIP_KEYS = { unwell: 'skip.unwell', out_of_stock: 'skip.out', other: 'skip.other' };

/**
 * Missed and skipped doses (newest first) with All / Missed / Skipped chips.
 * @param {{ doses: object[], tz: string }} props
 */
export function MissedDoseList({ doses, tz }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const [filter, setFilter] = useState('all');
  const list = doses
    .filter((d) =>
      filter === 'all' ? d.status === 'missed' || d.status === 'skipped' : d.status === filter,
    )
    .sort((a, b) => b.scheduledAt - a.scheduledAt);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="ms-section-title">{t('history.missedList')}</h2>
      <FilterChips
        label={t('record.filter')}
        value={filter}
        options={[
          { value: 'all', label: t('history.filterAll') },
          { value: 'missed', label: t('history.missed'), icon: XCircle },
          { value: 'skipped', label: t('history.skipped'), icon: SkipForward },
        ]}
        onChange={setFilter}
      />
      {list.length === 0 ? (
        <p className="text-ink-muted">{t('history.noMissed')}</p>
      ) : (
        <ul className="ms-list divide-y divide-outline-soft">
          {list.map((d) => {
            const missed = d.status === 'missed';
            return (
              <li key={d.id} className="flex flex-col gap-1 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-title font-bold">{d.brandName}</p>
                  <StatusChip status={d.status} />
                </div>
                <p className="text-ink-muted">
                  {longDate(d.scheduledAt, tz, language)} · {time12(d.scheduledAt, tz)}
                  {!missed &&
                    d.skipReason &&
                    SKIP_KEYS[d.skipReason] &&
                    ` · ${t(SKIP_KEYS[d.skipReason])}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
