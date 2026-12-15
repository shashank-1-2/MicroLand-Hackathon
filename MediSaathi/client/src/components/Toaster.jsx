import { useUi } from '../store/ui.js';
import { useT } from '../i18n/index.js';
import { Icon } from './Icon.jsx';

const ICON = { success: 'check', error: 'alert', info: 'info' };

/**
 * Snackbar (DESIGN.md §5): one at a time at the bottom, above the navigation bar,
 * shown for 8 s, at most one action. Fed by `useUi().toast()`.
 */
export function Toaster() {
  const t = useT();
  const toast = useUi((s) => s.toasts[s.toasts.length - 1]);
  const dismiss = useUi((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4"
      style={{ bottom: 'calc(var(--snack-offset, var(--space-4)) + env(safe-area-inset-bottom))' }}
    >
      {toast && (
        <div
          key={toast.id}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className="ms-snack pointer-events-auto w-full max-w-[var(--content-max)]"
        >
          <Icon name={ICON[toast.kind] ?? 'info'} size={24} />
          <span className="ms-snack__text">{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              className="ms-snack__action"
              onClick={() => {
                toast.action.onClick();
                dismiss(toast.id);
              }}
            >
              {toast.action.icon && <Icon name={toast.action.icon} size={22} />}
              {toast.action.label}
            </button>
          ) : (
            <button
              type="button"
              className="ms-snack__action"
              aria-label={t('common.close')}
              onClick={() => dismiss(toast.id)}
            >
              <Icon name="x" size={22} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
