import { useId } from 'react';
import { Icon } from './Icon.jsx';
import { useT } from '../i18n/index.js';

/** Switch (DESIGN.md §5): the whole 80 dp row toggles; 64×36 track; writes On/Off in words. */
export function Toggle({ label, description, checked, onChange, disabled = false }) {
  const id = useId();
  const t = useT();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={description ? `${id}-d` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`ms-switch ${checked ? 'is-on' : ''}`}
    >
      <span className="ms-switch__text">
        <span id={`${id}-l`} className="ms-switch__label">
          {label}
        </span>
        {description && (
          <span id={`${id}-d`} className="ms-switch__desc">
            {description}
          </span>
        )}
      </span>
      <span className="ms-switch__state" aria-hidden="true">
        {checked ? t('common.on') : t('common.off')}
      </span>
      <span className="ms-switch__track" aria-hidden="true">
        <span className="ms-switch__thumb">{checked && <Icon name="check" size={16} />}</span>
      </span>
    </button>
  );
}
