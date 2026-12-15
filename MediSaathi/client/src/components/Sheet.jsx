import { IconButton } from './IconButton.jsx';
import { useT } from '../i18n/index.js';
import { useModal } from './useModal.js';

/** BottomSheet (DESIGN.md §5): surface-3, radius-xl top, drag handle, 56 dp close. Back/Esc/scrim close it. */
export function Sheet({ open, onClose, title, children, actions }) {
  const t = useT();
  const ref = useModal(open, onClose);
  if (!open) return null;
  return (
    <div className="ms-sheet-wrap">
      <div className="ms-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="ms-sheet">
        <div className="ms-sheet__handle" aria-hidden="true" />
        <div className="ms-sheet__head">
          <h2 className="ms-sheet__title">{title}</h2>
          <IconButton icon="x" label={t('common.close')} onClick={onClose} />
        </div>
        <div className="text-body-lg">{children}</div>
        {actions && <div className="mt-5 flex flex-col gap-3">{actions}</div>}
      </div>
    </div>
  );
}
