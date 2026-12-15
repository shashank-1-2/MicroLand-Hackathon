import { useT } from '../../i18n/index.js';

/** ProgressRing (DESIGN.md §5): a count ("2/3 taken"), never a percentage. Fill taken, track surface-3. */
export function ProgressRing({ done, total, size = 104 }) {
  const t = useT();
  const sw = 12;
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  // Grows with Android's text zoom, otherwise the zoomed count would spill over the ring.
  const dim = `calc(${size} * var(--u) * var(--tz, 1))`;
  return (
    <div
      className="ms-ring"
      role="img"
      aria-label={t('ring.label', { done, total })}
      style={{ width: dim, height: dim }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="ms-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={sw}
          fill="none"
        />
        <circle
          className="ms-ring__fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={sw}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ms-ring__label">
        <strong>
          {done}/{total}
        </strong>
        <span>{t('ring.taken')}</span>
      </div>
    </div>
  );
}
