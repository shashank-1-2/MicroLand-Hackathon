import { Icon } from './Icon.jsx';
import { Button } from './Button.jsx';

const ICON = { reminders: 'bellOff', offline: 'wifiOff', error: 'alert', info: 'info' };

/**
 * Banner (DESIGN.md §5): one at a time, most urgent first.
 * @param {{ tone?: 'reminders'|'offline'|'error'|'info', title?: string, children?: import('react').ReactNode, icon?: string, actionLabel?: string, onAction?: () => void, className?: string }} props
 */
export function Banner({
  tone = 'info',
  title,
  children,
  icon,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`ms-banner ms-banner--${tone} ${className}`}
    >
      <Icon name={icon ?? ICON[tone]} />
      <div className="ms-banner__text">
        {title && <strong>{title}</strong>}
        {children && <span>{children}</span>}
      </div>
      {actionLabel && (
        <Button variant="text" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
