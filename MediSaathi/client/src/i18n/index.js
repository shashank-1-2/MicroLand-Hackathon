import { useCallback } from 'react';
import { useUi } from '../store/ui.js';
import { en } from './en.js';
import { hi } from './hi.js';

const DICTS = { en, hi };
export const LANGUAGES = ['en', 'hi'];

/**
 * Translate a key. Missing Hindi keys fall back to English, then to the key itself.
 * @param {'en'|'hi'} lang @param {string} key @param {Record<string, string|number>} [vars]
 */
export function translate(lang, key, vars) {
  let s = DICTS[lang]?.[key] ?? en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`).toString());
  return s;
}

/** Non-hook translate using the current language (for stores, libs, class components). */
export const t = (key, vars) => translate(useUi.getState().language, key, vars);

/** Hook: re-renders when the language changes. */
export function useT() {
  const lang = useUi((s) => s.language);
  return useCallback((key, vars) => translate(lang, key, vars), [lang]);
}
