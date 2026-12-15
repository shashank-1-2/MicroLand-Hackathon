/**
 * Android's font size setting reaches the WebView as a text zoom: font sizes grow (×1.5 at
 * "large"), boxes don't. Measure it and expose it as `--tz` on <html>, so the few places with
 * fixed-width boxes (navigation bar, progress ring) can compensate. 1 on the web.
 */
export function syncTextZoom() {
  const probe = document.createElement('span');
  probe.style.cssText =
    'position:absolute;visibility:hidden;font-size:100px;line-height:1;white-space:nowrap';
  probe.textContent = 'M';
  document.body.appendChild(probe);
  const tz = parseFloat(getComputedStyle(probe).fontSize) / 100 || 1;
  probe.remove();
  document.documentElement.style.setProperty('--tz', String(Math.min(Math.max(tz, 1), 2.5)));
}

/** Measure now and whenever the app comes back (the setting may have changed meanwhile). */
export function initTextZoom() {
  syncTextZoom();
  document.addEventListener(
    'visibilitychange',
    () => document.visibilityState === 'visible' && syncTextZoom(),
  );
}
