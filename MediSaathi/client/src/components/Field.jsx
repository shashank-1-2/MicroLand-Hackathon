import { useId } from 'react';
import { Icon } from './Icon.jsx';

/**
 * TextField (DESIGN.md §5): label always above, 64 dp box, 20 sp text, hint, and an error
 * that says how to fix it. `multiline` renders a textarea; `trailing` sits inside the box.
 * @param {{ label: import('react').ReactNode, hint?: string, error?: string, multiline?: boolean, trailing?: import('react').ReactNode, leading?: import('react').ReactNode } & import('react').InputHTMLAttributes<HTMLInputElement>} props
 */
export function Field({
  label,
  hint,
  error,
  multiline = false,
  trailing,
  leading,
  className = '',
  id,
  ...rest
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy =
    [hint && `${inputId}-hint`, error && `${inputId}-err`].filter(Boolean).join(' ') || undefined;
  const Input = multiline ? 'textarea' : 'input';
  return (
    <div className={`ms-field ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={inputId} className="ms-field__label">
        {label}
      </label>
      <div className="ms-field__box">
        {leading}
        <Input
          id={inputId}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          className="ms-field__input"
          {...rest}
        />
        {trailing}
      </div>
      {hint && (
        <p id={`${inputId}-hint`} className="ms-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-err`} role="alert" className="ms-field__error">
          <Icon name="alert" size={22} />
          {error}
        </p>
      )}
    </div>
  );
}
