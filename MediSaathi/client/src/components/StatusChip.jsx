import { Icon } from './Icon.jsx';
import { useT } from '../i18n/index.js';

const STATUS = {
  taken: 'check',
  missed: 'x',
  skipped: 'skip',
  due: 'bell',
  upcoming: 'clock',
  late: 'alert',
  low: 'alert',
};

/**
 * Read-only status: icon + word + colour (DESIGN.md §5 status vocabulary).
 * @param {{ status: 'taken'|'missed'|'skipped'|'due'|'upcoming'|'late'|'low', children?: import('react').ReactNode }} props
 */
export function StatusChip({ status, children }) {
  const t = useT();
  const s = STATUS[status] ? status : 'upcoming';
  return (
    <span className={`ms-chip ms-chip--${s}`}>
      <Icon name={STATUS[s]} size={22} />
      <span>{children ?? t(`status.${s}`)}</span>
    </span>
  );
}
