import { create } from 'zustand';
import { getPref, setPref } from '../native/prefs.js';
import { syncStatusBar } from '../native/statusBar.js';

let toastSeq = 0;
const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function applyTheme(theme, largeText) {
  const dark = theme === 'dark' || (theme === 'system' && media?.matches);
  document.documentElement.classList.toggle('dark', !!dark);
  document.documentElement.classList.toggle('large-text', !!largeText);
  syncStatusBar(!!dark);
}

function applyLanguage(language) {
  document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
}

export const useUi = create((set, get) => ({
  theme: 'system',
  largeText: false,
  /** @type {'en'|'hi'} */
  language: 'en',
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  toasts: [],

  async init() {
    const theme = await getPref('theme', 'system');
    const largeText = await getPref('largeText', false);
    const language = await getPref('language', 'en');
    set({ theme, largeText, language });
    applyTheme(theme, largeText);
    applyLanguage(language);
    media?.addEventListener('change', () => applyTheme(get().theme, get().largeText));
    window.addEventListener('online', () => set({ online: true }));
    window.addEventListener('offline', () => set({ online: false }));
  },
  setTheme(theme) {
    set({ theme });
    setPref('theme', theme);
    applyTheme(theme, get().largeText);
  },
  setLargeText(largeText) {
    set({ largeText });
    setPref('largeText', largeText);
    applyTheme(get().theme, largeText);
  },
  /** @param {'en'|'hi'} language */
  setLanguage(language) {
    if (!['en', 'hi'].includes(language)) return;
    set({ language });
    setPref('language', language);
    applyLanguage(language);
  },
  /** Apply theme/large text/language saved on the user's profile (on login). */
  applyFromProfile({ theme, largeText, language } = {}) {
    if (['system', 'light', 'dark'].includes(theme)) get().setTheme(theme);
    if (typeof largeText === 'boolean') get().setLargeText(largeText);
    if (['en', 'hi'].includes(language)) get().setLanguage(language);
  },
  /**
   * Snackbar message (one shown at a time, 8 s).
   * @param {string} text already translated @param {'info'|'success'|'error'} [kind]
   * @param {{ label: string, icon?: string, onClick: () => void }} [action] at most one (usually Undo)
   */
  toast(text, kind = 'info', action) {
    const id = ++toastSeq;
    set({ toasts: [...get().toasts, { id, text, kind, action }].slice(-3) });
    setTimeout(() => get().dismiss(id), 8000);
  },
  dismiss(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));

export const isDarkNow = () => document.documentElement.classList.contains('dark');
