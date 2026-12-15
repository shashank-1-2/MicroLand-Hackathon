import { Icon } from './Icon.jsx';

/**
 * 56 dp icon-only button. `label` is required (it becomes the accessible name).
 * @param {{ icon: string|import('react').ComponentType<any>, label: string } & import('react').ButtonHTMLAttributes<HTMLButtonElement>} props
 */
export function IconButton({ icon, label, className = '', type = 'button', ...rest }) {
  const C = typeof icon === 'string' ? null : icon;
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`ms-iconbtn ${className}`}
      {...rest}
    >
      {C ? <C className="size-6" aria-hidden="true" /> : <Icon name={icon} />}
    </button>
  );
}
