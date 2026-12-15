import { DOCTOR_SUFFIX, SEVERITY_RANK } from '@ms/shared';

export const DDINTER = { name: 'DDInter 2.0', url: 'https://ddinter2.scbdd.com/', license: 'CC BY-NC-SA 4.0' };
export const NOT_FOUND_DISCLAIMER = `Not finding an interaction does not mean it is safe. ${DOCTOR_SUFFIX}`;

/**
 * Check every unordered pair of generics against the DDInter subset.
 * @param {ReturnType<import('./drugIndex.js').createDrugIndex>} index
 * @param {string[]} generics
 */
export function checkInteractions(index, generics) {
  const names = [...new Set(generics.map(index.normalizeGeneric))];
  const interactions = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const hit = index.pair(names[i], names[j]);
      if (hit) {
        interactions.push({ pair: [names[i], names[j]].sort(), severity: hit.level, source: DDINTER });
      }
    }
  }
  interactions.sort((a, b) => (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0));
  return {
    checked: names.length,
    interactions,
    unknown: names.filter((n) => !index.isKnownGeneric(n)),
    disclaimer: NOT_FOUND_DISCLAIMER,
  };
}
