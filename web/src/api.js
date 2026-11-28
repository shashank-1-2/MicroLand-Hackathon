import { isNative, toNative, ask } from './bridge.js';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';
let pin = ''; // kept in memory only

async function request(path, method = 'GET', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(pin && { 'x-pin': pin }) },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

// Asks for the caregiver PIN (fingerprint on the phone once the PIN is saved there).
async function unlock() {
  const saved = isNative() ? await ask('REQUEST_UNLOCK', 'UNLOCK_RESULT') : null;
  const entered = saved || window.prompt('Caregiver PIN');
  if (!entered) throw new Error('Cancelled');
  await request('/api/caregiver/verify', 'POST', { pin: entered });
  pin = entered;
  toNative('SAVE_PIN', entered);
  setTimeout(() => { pin = ''; }, 5 * 60 * 1000);
}

export async function api(path, method, body) {
  try {
    return await request(path, method, body);
  } catch (e) {
    if (e.status !== 401 || path.endsWith('/verify')) throw e;
    pin = '';
    try {
      await unlock();
    } catch (err) {
      if (err.status === 401) toNative('CLEAR_PIN');
      throw err;
    }
    return request(path, method, body);
  }
}

export async function syncAlarms() {
  if (isNative()) toNative('SCHEDULE_ALARMS', await api('/api/doses/upcoming'));
}
