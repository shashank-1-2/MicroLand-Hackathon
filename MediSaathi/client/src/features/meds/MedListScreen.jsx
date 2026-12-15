import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Trash2 } from 'lucide-react';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { requireUnlock } from '../../store/device.js';
import { useMedications } from '../../hooks/useMedications.js';
import { deleteMedication } from '../../lib/meds.js';
import { foodKey, hhmmTo12 } from '../../lib/time.js';
import { useT } from '../../i18n/index.js';
import { TopAppBar } from '../../components/TopAppBar.jsx';
import { MedicineRow } from '../../components/MedicineRow.jsx';
import { IconButton } from '../../components/IconButton.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { icon } from '../../components/Icon.jsx';

const MedsIcon = icon('meds');

function daysLeft(m) {
  const perDay = (m.dosePerIntake ?? 1) * (m.times?.length ?? 1);
  return perDay > 0 ? Math.floor(Math.max(0, m.stockCount) / perDay) : null;
}
const isLow = (m) => m.stockCount <= m.refillThreshold;

/** Medicines (DESIGN.md §6): MedicineRow list, low stock first, one filled "Add medicine". */
export function MedListScreen() {
  const navigate = useNavigate();
  const t = useT();
  const user = useSession((s) => s.user);
  const tz = useSession((s) => s.profile?.timezone);
  const toast = useUi((s) => s.toast);
  const { data: meds, loading } = useMedications(user.uid);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const sorted = [...meds].sort((a, b) => Number(isLow(b)) - Number(isLow(a)));

  async function confirmDelete() {
    if (!(await requireUnlock('bio.reasonDelete'))) {
      toast(t('bio.notConfirmed'), 'info');
      return;
    }
    setBusy(true);
    try {
      await deleteMedication(user.uid, toDelete.id, tz);
      toast(t('meds.removed', { brand: toDelete.brandName }), 'success');
    } catch {
      toast(t('meds.removeErr'), 'error');
    }
    setBusy(false);
    setToDelete(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('meds.title')} />
      <BigButton icon="plus" onClick={() => navigate('/p/meds/new')}>
        {t('meds.add')}
      </BigButton>

      {loading ? (
        <Spinner label={t('meds.loading')} />
      ) : meds.length === 0 ? (
        <EmptyState icon={MedsIcon} title={t('meds.emptyTitle')} text={t('meds.emptyText')} />
      ) : (
        <ul className="ms-list divide-y divide-outline-soft">
          {sorted.map((m) => {
            const days = daysLeft(m);
            const stock =
              t('meds.left', { n: Math.max(0, m.stockCount) }) +
              (days !== null
                ? ` · ${days === 1 ? t('meds.day') : t('meds.days', { n: days })}`
                : '');
            return (
              <li key={m.id}>
                <MedicineRow
                  name={m.brandName}
                  color={m.color}
                  low={isLow(m)}
                  meta={`${m.times.map(hhmmTo12).join(', ')} · ${t(foodKey(m.mealRelation))}`}
                  sub={
                    [m.strength, m.generics.join(' + ')].filter(Boolean).join(' · ') + ' · ' + stock
                  }
                  trailing={
                    <IconButton
                      icon={Trash2}
                      label={t('meds.removeAria', { brand: m.brandName })}
                      onClick={() => setToDelete(m)}
                    />
                  }
                />
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={t('meds.removeTitle', { brand: toDelete?.brandName ?? '' })}
        confirmLabel={t('meds.removeYes')}
        cancelLabel={t('meds.keep')}
        confirmIcon={Trash2}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        {t('meds.removeText')}
      </ConfirmDialog>
    </div>
  );
}
