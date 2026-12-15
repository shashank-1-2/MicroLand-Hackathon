/**
 * Deterministic dose event ID built from the user's local date/time.
 * @param {string} medId
 * @param {string} yyyyMMdd e.g. "20261205"
 * @param {string} HHmm e.g. "0830"
 * @returns {string}
 */
export function doseEventId(medId, yyyyMMdd, HHmm) {
  if (!medId || !/^\d{8}$/.test(yyyyMMdd) || !/^\d{4}$/.test(HHmm)) {
    throw new Error('doseEventId: invalid input');
  }
  return `${medId}_${yyyyMMdd}_${HHmm}`;
}

/**
 * Stable positive 31-bit integer from a string (djb2). Android notification IDs must be ints.
 * @param {string} str
 * @returns {number}
 */
export function notificationId(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  }
  const id = h & 0x7fffffff;
  return id === 0 ? 1 : id;
}

/** Sorted, lower-cased pair key so (a,b) and (b,a) match. */
export function pairKey(a, b) {
  return [a.toLowerCase().trim(), b.toLowerCase().trim()].sort().join('|');
}
