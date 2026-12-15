import { Sheet } from '../../components/Sheet.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { useT } from '../../i18n/index.js';

/** Shows the tool-backed reasons for one item (or for the whole plan). */
export function WhySheet({ open, title, reasons, onClose }) {
  const t = useT();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      actions={
        <BigButton variant="outlined" onClick={onClose}>
          {t('common.close')}
        </BigButton>
      }
    >
      {reasons.length ? (
        <ul className="mb-4 flex flex-col gap-3">
          {reasons.map((r, i) => (
            <li key={i} className="ms-card">
              <p className="font-bold">{r.item}</p>
              <p>{r.why}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-ink-muted">{t('assistant.noReason')}</p>
      )}
      <p className="text-body text-ink-muted">{t('assistant.whyNote')}</p>
    </Sheet>
  );
}
