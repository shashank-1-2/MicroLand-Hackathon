import { Archive } from 'lucide-react';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { useMedications } from '../../hooks/useMedications.js';
import { shortDate } from '../../lib/time.js';
import { MedicineRow } from '../../components/MedicineRow.jsx';

/**
 * Stopped medicines (active: false) with start/stop dates, newest stop first. Read-only.
 * @param {{ uid: string }} props
 */
export function PastMedicines({ uid }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const { data, loading } = useMedications(uid, false);
  const meds = [...data].sort((a, b) => (b.endDate ?? '').localeCompare(a.endDate ?? ''));

  return (
    <section className="flex flex-col gap-3">
      <h2 className="ms-section-title flex items-center gap-2">
        <Archive className="size-6" aria-hidden="true" />
        {t('past.title')}
      </h2>
      {!loading && meds.length === 0 ? (
        <p className="text-ink-muted">{t('past.empty')}</p>
      ) : (
        <ul className="ms-list divide-y divide-outline-soft">
          {meds.map((m) => (
            <li key={m.id}>
              <MedicineRow
                name={m.brandName}
                color={m.color}
                meta={[m.strength, m.generics?.join(' + ')].filter(Boolean).join(' · ')}
                sub={
                  m.endDate
                    ? t('past.dates', {
                        start: shortDate(m.startDate, language),
                        end: shortDate(m.endDate, language),
                      })
                    : t('past.started', { start: shortDate(m.startDate, language) })
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
