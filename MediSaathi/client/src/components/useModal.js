import { useEffect, useRef } from 'react';
import { pushBackHandler } from '../native/back.js';

/**
 * Shared modal behaviour: focus moves in and is restored, Esc and Android Back close it.
 * @param {boolean} open @param {() => void} onClose @returns {import('react').RefObject<HTMLDivElement>}
 */
export function useModal(open, onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    // A marked element (the safe choice) wins; one combined selector would return
    // whichever matching element comes first in the DOM.
    const root = ref.current;
    (
      root?.querySelector('[data-autofocus]') ??
      root?.querySelector('button, [href], input, select, textarea')
    )?.focus();
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    const popBack = pushBackHandler(() => closeRef.current());
    return () => {
      document.removeEventListener('keydown', onKey);
      popBack();
      prev?.focus?.();
    };
  }, [open]);
  return ref;
}
