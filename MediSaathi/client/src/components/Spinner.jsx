import { useT } from '../i18n/index.js';

/** Spinner with a reassuring label. */
export function Spinner({ label, className = '' }) {
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 text-body text-ink-muted ${className}`}
    >
      <span className="ms-spin text-primary" aria-hidden="true" />
      <span>{label ?? t('common.loading')}</span>
    </div>
  );
}
