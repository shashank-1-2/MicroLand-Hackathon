import { Icon } from './Icon.jsx';
import { useT } from '../i18n/index.js';

const MAP = {
  major: { icon: 'octagon', cls: 'ms-chip--missed' },
  moderate: { icon: 'alert', cls: 'ms-chip--late' },
  minor: { icon: 'info', cls: 'ms-chip--neutral' },
  unknown: { icon: 'info', cls: 'ms-chip--neutral' },
};

/** Severity chip: icon + word + colour (never colour alone). */
export function SeverityBadge({ severity }) {
  const t = useT();
  const key = MAP[severity] ? severity : 'unknown';
  return (
    <span className={`ms-chip ${MAP[key].cls}`}>
      <Icon name={MAP[key].icon} size={22} />
      {t(`severity.${key}`)}
    </span>
  );
}
