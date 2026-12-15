import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { useModal } from './useModal.js';

/**
 * ConfirmDialog (DESIGN.md §5): stacked 64 dp buttons; the cancel label says what staying means.
 * Focus starts on the safe choice.
 * @param {{ open: boolean, title: string, children?: import('react').ReactNode, confirmLabel: string, cancelLabel: string, confirmIcon?: string|import('react').ComponentType<any>, icon?: string, danger?: boolean, busy?: boolean, onConfirm: () => void, onCancel: () => void }} props
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  confirmIcon,
  icon = 'alert',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const ref = useModal(open, onCancel);
  if (!open) return null;
  return (
    <div className="ms-dialog-wrap">
      <div className="ms-scrim" onClick={onCancel} aria-hidden="true" />
      <div ref={ref} role="alertdialog" aria-modal="true" aria-label={title} className="ms-dialog">
        <div className={`ms-dialog__icon ${danger ? '' : 'ms-dialog__icon--neutral'}`}>
          <Icon name={icon} size={34} />
        </div>
        <h2 className="ms-dialog__title">{title}</h2>
        {children && <div className="ms-dialog__text">{children}</div>}
        <div className="ms-dialog__actions">
          <Button
            size="lg"
            block
            variant={danger ? 'danger' : 'filled'}
            icon={confirmIcon}
            loading={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
          <Button
            size="lg"
            block
            variant="outlined"
            disabled={busy}
            onClick={onCancel}
            data-autofocus
          >
            {cancelLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
