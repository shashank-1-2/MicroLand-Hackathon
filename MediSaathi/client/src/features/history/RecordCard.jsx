import { Pencil, Trash2 } from 'lucide-react';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { shortDate } from '../../lib/time.js';
import { Card } from '../../components/Card.jsx';
import { Button } from '../../components/Button.jsx';
import { RECORD_ICONS } from './recordTypes.js';

/**
 * One health record: type icon + word, title, date, details. Edit/Delete unless read-only.
 * @param {{ record: object, readOnly?: boolean, onEdit?: (r: object) => void, onDelete?: (r: object) => void }} props
 */
export function RecordCard({ record, readOnly = false, onEdit, onDelete }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const Icon = RECORD_ICONS[record.type] ?? RECORD_ICONS.note;
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        <div className="mt-1 flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-on-primary-soft">
          <Icon className="size-6" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <p className="text-label font-bold text-ink-muted">
            {t(`record.type.${record.type}`)} · {shortDate(record.date, language)}
          </p>
          <p className="text-title font-bold break-words">{record.title}</p>
          {record.details && (
            <p className="mt-1 whitespace-pre-line break-words">{record.details}</p>
          )}
        </div>
      </div>
      {!readOnly && (
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="text"
            icon={Pencil}
            onClick={() => onEdit(record)}
            aria-label={t('record.editAria', { title: record.title })}
          >
            {t('record.edit')}
          </Button>
          <Button
            variant="text"
            icon={Trash2}
            onClick={() => onDelete(record)}
            aria-label={t('record.deleteAria', { title: record.title })}
          >
            {t('record.delete')}
          </Button>
        </div>
      )}
    </Card>
  );
}
