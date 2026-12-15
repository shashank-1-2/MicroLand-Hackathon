import { Minus, Plus } from 'lucide-react';
import { useT } from '../i18n/index.js';

const BTN =
  'flex size-[var(--touch-min)] shrink-0 items-center justify-center rounded-md border-2 border-outline bg-surface text-ink disabled:opacity-40';

/** Number stepper with 56 dp − / + buttons. */
export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1, suffix = '' }) {
  const t = useT();
  const clamp = (v) => Math.min(max, Math.max(min, v));
  return (
    <div className="flex flex-col gap-2">
      <span className="ms-field__label">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label={t('stepper.less', { label })}
          onClick={() => onChange(clamp(value - step))}
          disabled={value <= min}
          className={BTN}
        >
          <Minus className="size-6" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="decimal"
          aria-label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
          className="min-h-[var(--touch-min)] w-24 rounded-md border-2 border-outline bg-surface text-center text-body-lg font-bold text-ink"
        />
        <button
          type="button"
          aria-label={t('stepper.more', { label })}
          onClick={() => onChange(clamp(value + step))}
          disabled={value >= max}
          className={BTN}
        >
          <Plus className="size-6" aria-hidden="true" />
        </button>
        {suffix && <span className="text-ink-muted">{suffix}</span>}
      </div>
    </div>
  );
}
