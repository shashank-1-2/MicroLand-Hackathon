import { App } from '@capacitor/app';
import { isNative } from '../lib/platform.js';

/** Open sheets/dialogs register here; Android Back closes the top one first (DESIGN.md §7). */
const stack = [];

/** @param {() => void} fn @returns {() => void} unregister */
export function pushBackHandler(fn) {
  stack.push(fn);
  return () => {
    const i = stack.lastIndexOf(fn);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Android Back: close the top sheet/dialog, else go back a screen, else leave the app. */
export function initBackButton() {
  if (!isNative) return;
  App.addListener('backButton', ({ canGoBack }) => {
    const top = stack[stack.length - 1];
    if (top) top();
    else if (canGoBack) window.history.back();
    else App.exitApp();
  });
}
