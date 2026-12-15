import { Icon } from './Icon.jsx';

/** Old variant names still accepted, so nothing breaks while screens move over. */
const ALIAS = { primary: 'filled', secondary: 'outlined', ghost: 'text' };

/**
 * Button (DESIGN.md §5). One filled (or taken) button per screen; `taken` only marks a dose;
 * `danger` only inside a ConfirmDialog. md 56 dp · lg 64 dp · xl 80 dp.
 * `icon` is a name from the own set (string) or an icon component (lucide).
 * @param {{ variant?: 'filled'|'tonal'|'outlined'|'text'|'taken'|'danger'|'haldi'|'primary'|'secondary'|'ghost', size?: 'md'|'lg'|'xl', icon?: string|import('react').ComponentType<any>, loading?: boolean, block?: boolean } & import('react').ButtonHTMLAttributes<HTMLButtonElement>} props
 */
export function Button({
  variant = 'filled',
  size = 'md',
  icon,
  loading = false,
  block = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}) {
  const v = ALIAS[variant] ?? variant;
  const iconSize = size === 'xl' ? 34 : 28;
  let glyph = null;
  if (loading) glyph = <span className="ms-spin" aria-hidden="true" />;
  else if (typeof icon === 'string') glyph = <Icon name={icon} size={iconSize} />;
  else if (icon) {
    const C = icon;
    glyph = (
      <C className={size === 'xl' ? 'size-8 shrink-0' : 'size-6 shrink-0'} aria-hidden="true" />
    );
  }
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`ms-btn ms-btn--${v} ms-btn--${size} ${block ? 'ms-btn--block' : ''} ${className}`}
      {...rest}
    >
      {glyph}
      {children != null && <span>{children}</span>}
    </button>
  );
}
