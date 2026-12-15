import { useState } from 'react';
import { ClipboardList, Trash2 } from 'lucide-react';
import { HEALTH_RECORD_TYPES, TZ_DEFAULT } from '@ms/shared';
import { useUi } from '../../store/ui.js';
import { requireUnlock } from '../../store/device.js';
import { useT } from '../../i18n/index.js';
import { useHealthRecords } from '../../hooks/useHealthRecords.js';
import { addRecord, deleteRecord, updateRecord } from '../../lib/healthRecords.js';
import { Spinner } from '../../components/Spinner.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { FilterChips } from '../../components/FilterChips.jsx';
import { RecordCard } from './RecordCard.jsx';
import { RecordSheet } from './RecordSheet.jsx';
import { RECORD_ICONS } from './recordTypes.js';

/**
 * Health record (medical history): allergy/condition chips, type filter, newest-first timeline.
 * Patients can add/edit/delete; caregivers see it read-only.
 * @param {{ uid: string, tz?: string, readOnly?: boolean }} props
 */
export function HealthRecordTab({ uid, tz = TZ_DEFAULT, readOnly = false }) {
  const t = useT();
  const toast = useUi((s) => s.toast);
  const { data: records, loading } = useHealthRecords(uid);
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, record = edit
  const [toDelete, setToDelete] = useState(null);

  // Writes are not awaited: they queue offline and the listener shows them at once.
  function save(rec) {
    const isEdit = !!editing?.id;
    const p = isEdit ? updateRecord(uid, editing.id, rec) : addRecord(uid, rec);
    p.catch(() => toast(t('record.saveErr'), 'error'));
    toast(isEdit ? t('record.updated') : t('record.saved'), 'success');
    setEditing(null);
  }

  async function confirmDelete() {
    if (!(await requireUnlock('bio.reasonDelete'))) {
      toast(t('bio.notConfirmed'), 'info');
      return;
    }
    deleteRecord(uid, toDelete.id).catch(() => toast(t('record.saveErr'), 'error'));
    toast(t('record.deleted'), 'success');
    setToDelete(null);
  }

  const keyFacts = records.filter((r) => r.type === 'allergy' || r.type === 'condition');
  const shown = filter === 'all' ? records : records.filter((r) => r.type === filter);

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && (
        <BigButton icon="plus" onClick={() => setEditing({})}>
          {t('record.add')}
        </BigButton>
      )}

      {loading ? (
        <Spinner />
      ) : records.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={t('record.emptyTitle')}
          text={readOnly ? undefined : t('record.emptyText')}
        />
      ) : (
        <>
          {keyFacts.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="ms-section-title">{t('record.keyFacts')}</h2>
              <ul className="flex flex-wrap gap-2">
                {keyFacts.map((r) => {
                  const Icon = RECORD_ICONS[r.type];
                  const cls =
                    r.type === 'allergy'
                      ? 'bg-missed-soft text-on-missed-soft'
                      : 'bg-primary-soft text-on-primary-soft';
                  return (
                    <li
                      key={r.id}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-sm px-3 py-1 font-bold ${cls}`}
                    >
                      <Icon className="size-5 shrink-0" aria-hidden="true" />
                      <span className="sr-only">{t(`record.type.${r.type}`)}:</span>
                      <span>{r.title}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <FilterChips
            label={t('record.filter')}
            value={filter}
            options={[
              { value: 'all', label: t('history.filterAll') },
              ...HEALTH_RECORD_TYPES.map((v) => ({
                value: v,
                label: t(`record.type.${v}`),
                icon: RECORD_ICONS[v],
              })),
            ]}
            onChange={setFilter}
          />

          {shown.length === 0 ? (
            <p className="py-6 text-center text-ink-muted">{t('record.noneOfType')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {shown.map((r) => (
                <li key={r.id}>
                  <RecordCard
                    record={r}
                    readOnly={readOnly}
                    onEdit={setEditing}
                    onDelete={setToDelete}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {!readOnly && (
        <>
          <RecordSheet
            open={!!editing}
            record={editing?.id ? editing : null}
            tz={tz}
            onClose={() => setEditing(null)}
            onSave={save}
          />
          <ConfirmDialog
            open={!!toDelete}
            title={t('record.deleteTitle', { title: toDelete?.title ?? '' })}
            confirmLabel={t('record.deleteYes')}
            cancelLabel={t('record.keep')}
            confirmIcon={Trash2}
            onConfirm={confirmDelete}
            onCancel={() => setToDelete(null)}
          >
            {t('record.deleteText')}
          </ConfirmDialog>
        </>
      )}
    </div>
  );
}
