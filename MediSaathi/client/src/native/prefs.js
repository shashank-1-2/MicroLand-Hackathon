// Key/value prefs. Web: localStorage. M4 swaps native to @capacitor/preferences.

export async function getPref(key, fallback = null) {
  try {
    const v = localStorage.getItem(`ms:${key}`);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}

export async function setPref(key, value) {
  try {
    localStorage.setItem(`ms:${key}`, JSON.stringify(value));
  } catch {
    /* storage unavailable: ignore */
  }
}
