import { Sheet } from '../../components/Sheet.jsx';
import { Button } from '../../components/Button.jsx';
import { useT } from '../../i18n/index.js';

const REASONS = [
  ['unwell', 'skip.unwell'],
  ['out_of_stock', 'skip.out'],
  ['other', 'skip.other'],
];

/** Ask why a dose is skipped. */
export function SkipSheet({ dose, onPick, onClose }) {
  const t = useT();
  return (
    <Sheet
      open={!!dose}
      onClose={onClose}
      title={t('skip.title', { brand: dose?.brandName ?? '' })}
    >
      <p className="mb-4 text-ink-muted">{t('skip.why')}</p>
      <div className="flex flex-col gap-3">
        {REASONS.map(([value, label]) => (
          <Button key={value} size="lg" block variant="outlined" onClick={() => onPick(value)}>
            {t(label)}
          </Button>
        ))}
      </div>
    </Sheet>
  );
}
