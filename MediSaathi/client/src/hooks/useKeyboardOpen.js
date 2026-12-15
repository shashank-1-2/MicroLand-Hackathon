import { useEffect, useState } from 'react';

const NO_KEYBOARD = new Set(['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color', 'time', 'date', 'datetime-local', 'month', 'week']);

/** @param {EventTarget | null} el */
function opensKeyboard(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
  return el.tagName === 'INPUT' && !NO_KEYBOARD.has(/** @type {HTMLInputElement} */ (el).type);
}

/** The keyboard takes far more than this; smaller changes are browser chrome. */
const KEYBOARD_MIN_PX = 150;

const viewportHeight = () => window.visualViewport?.height ?? window.innerHeight;

/**
 * True while the soft keyboard is open on a touch screen: a text field has
 * focus AND the viewport has shrunk (so closing the keyboard with Back, which
 * keeps focus, shows the tabs again). Used to hide the fixed bottom tabs so they
 * don't ride on top of the keyboard and cover dropdowns. Always false with a mouse.
 * @returns {boolean}
 */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!window.matchMedia?.('(pointer: coarse)').matches) return undefined;
    let full = viewportHeight();
    const sync = () => {
      const h = viewportHeight();
      if (!opensKeyboard(document.activeElement)) full = Math.max(full, h);
      setOpen(opensKeyboard(document.activeElement) && full - h > KEYBOARD_MIN_PX);
    };
    const resetFull = () => {
      full = viewportHeight();
      sync();
    };
    // focusout fires before focus moves; wait a tick so field→field doesn't flicker.
    const onOut = () => setTimeout(sync, 0);
    const vv = window.visualViewport;
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', onOut);
    (vv ?? window).addEventListener('resize', sync);
    window.addEventListener('orientationchange', resetFull);
    return () => {
      document.removeEventListener('focusin', sync);
      document.removeEventListener('focusout', onOut);
      (vv ?? window).removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', resetFull);
    };
  }, []);
  return open;
}
