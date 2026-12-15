import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { isNative } from '../lib/platform.js';

/**
 * Status-bar and navigation-bar icons follow the app theme (DESIGN.md §7). The WebView is
 * edge-to-edge, so the bar backgrounds are our own `.ms-sysbar` strips in `paper`; only the
 * icon colour is set here. On the web, the browser's theme-color follows `paper`.
 */
export async function syncStatusBar(dark) {
  const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', paper || (dark ? '#14130f' : '#fbf8f3'));
  if (!isNative) return;
  try {
    // DARK = light icons for a dark background; LIGHT = dark icons. No `bar` → both bars.
    await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  } catch {
    // Older Android versions may not support styling the navigation bar; nothing to do.
  }
}
