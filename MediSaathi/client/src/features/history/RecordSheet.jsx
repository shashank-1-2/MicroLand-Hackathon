import { useEffect, useState } from 'react';
import { HEALTH_RECORD_TYPES, healthRecordSchema, localDateStr } from '@ms/shared';
import { useT } from '../../i18n/index.js';
import { Sheet } from '../../components/Sheet.jsx';
import { Field } from '../../components/Field.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { FilterChips } from '../../components/FilterChips.jsx';
import { RECORD_ICONS } from './recordTypes.js';

const empty = (tz) => ({
  type: 'condition',
  title: '',
  date: localDateStr(new Date(), tz),
  details: '',
});

/**
 * Add / edit a health record. Calls onSave with the parsed healthRecordSchema output.
 * @param {{ open: boolean, record?: object|null, tz: string, onClose: () => void, onSave: (rec: object) => void }} props
 */
export function RecordSheet({ open, record, tz, onClose, onSave }) {
  const t = useT();
  const [form, setForm] = useState(() => empty(tz));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setForm(
      record
        ? {
            type: record.type,
            title: record.title,
            date: record.date,
            details: record.details ?? '',
          }
        : empty(tz),
    );
    setErrors({});
  }, [open, record, tz]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));

  function submit(e) {
    e.preventDefault();
    const r = healthRecordSchema.safeParse(form);
    if (!r.success) {
      const errs = {};
      for (const i of r.error.issues) {
        const k = i.path[0];
        if (!errs[k])
          errs[k] =
            k === 'title' && !form.title.trim()
              ? t('record.titleErr')
              : k === 'date'
                ? t('record.dateErr')
                : t('record.tooLong');
      }
      setErrors(errs);
      return;
    }
    onSave(r.data);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={record ? t('record.editTitle') : t('record.addTitle')}
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <fieldset>
          <legend className="ms-field__label mb-2">{t('record.typeLabel')}</legend>
          <FilterChips
            label={t('record.typeLabel')}
            value={form.type}
            options={HEALTH_RECORD_TYPES.map((v) => ({
              value: v,
              label: t(`record.type.${v}`),
              icon: RECORD_ICONS[v],
            }))}
            onChange={set('type')}
          />
        </fieldset>
        <Field
          label={t('record.titleLabel')}
          hint={t('record.titleHint')}
          value={form.title}
          onChange={set('title')}
          maxLength={80}
          error={errors.title}
        />
        <Field
          label={t('record.dateLabel')}
          type="date"
          value={form.date}
          onChange={set('date')}
          error={errors.date}
        />
        <Field
          label={t('record.detailsLabel')}
          multiline
          rows={3}
          maxLength={500}
          value={form.details}
          onChange={set('details')}
          hint={t('record.detailsHint', { n: form.details.length })}
          error={errors.details}
        />
        <BigButton type="submit" icon="check">
          {t('record.save')}
        </BigButton>
      </form>
    </Sheet>
  );
}
