import { auth } from './firebase.js';
import { t } from '../i18n/index.js';

const BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(code, message, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// Messages in the current language (errors.* keys).
const MSG = new Proxy({}, { get: (_, code) => t(`errors.${String(code)}`) });

/**
 * Fetch wrapper: attaches the Firebase ID token, times out, maps errors to plain messages.
 * @param {string} path e.g. '/api/drugs/search?q=telma'
 * @param {{ method?: string, body?: unknown, timeoutMs?: number }} [opts]
 */
export async function api(path, { method = 'GET', body, timeoutMs = 20000 } = {}) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new ApiError('OFFLINE', MSG.OFFLINE);
  const token = await auth.currentUser?.getIdToken();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    if (res.status === 401) throw new ApiError('UNAUTHENTICATED', MSG.UNAUTHENTICATED, 401);
    if (res.status === 429) throw new ApiError('RATE_LIMITED', MSG.RATE_LIMITED, 429);
    if (res.status >= 500) throw new ApiError('SERVER', MSG.SERVER, res.status);
    throw new ApiError(data.error ?? 'BAD_REQUEST', data.message ?? t('errors.generic'), res.status);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError('SERVER', MSG.SERVER);
  } finally {
    clearTimeout(timer);
  }
}
