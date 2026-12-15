/** Short confirm vibration (on Taken only, DESIGN.md §7). Silently does nothing where unsupported. */
export function confirmBuzz() {
  try {
    navigator.vibrate?.(40);
  } catch {
    // ignore
  }
}
