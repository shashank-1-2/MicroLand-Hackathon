import { readFile } from 'node:fs/promises';
import Fuse from 'fuse.js';
import { pairKey } from '@ms/shared';

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const squash = (s) => norm(s).replace(/[\s\-/]/g, '');

/**
 * In-memory drug index: brand search (Fuse), synonym normalisation, interaction pairs.
 * @param {{ brands: object[], synonyms: Record<string,string>, pairs: Record<string,{level:string}> }} data
 */
export function createDrugIndex({ brands, synonyms, pairs }) {
  const byId = new Map(brands.map((b) => [b.id, b]));
  const syn = new Map(Object.entries(synonyms).map(([k, v]) => [norm(k), norm(v)]));
  const pairMap = new Map(Object.entries(pairs));

  /** Indian/common name → DDInter name. */
  const normalizeGeneric = (name) => syn.get(norm(name)) ?? norm(name);

  // Every generic name we know about (brands + pair names), normalised.
  const knownGenerics = new Set(brands.flatMap((b) => b.generics.map(normalizeGeneric)));
  for (const k of pairMap.keys()) k.split('|').forEach((g) => knownGenerics.add(g));

  const docs = brands.map((b) => ({
    ...b,
    _squashed: squash(b.brand),
    _syn: b.generics.map(normalizeGeneric),
  }));
  // Threshold 0.35 tolerates typos and voice mistakes ("glyco met").
  const fuse = new Fuse(docs, {
    threshold: 0.35,
    ignoreLocation: true,
    ignoreFieldNorm: true, // don't favour short names (Telma-H) over list order (Telma 40)
    includeScore: true,
    keys: [
      { name: 'brand', weight: 3 },
      { name: '_squashed', weight: 2 },
      { name: 'generics', weight: 1 },
      { name: '_syn', weight: 1 },
    ],
  });
  const strip = ({ _squashed, _syn, ...b }) => b;

  return {
    stats: () => ({ drugs: brands.length, pairs: pairMap.size }),
    getById: (id) => byId.get(id) ?? null,
    normalizeGeneric,
    isKnownGeneric: (g) => knownGenerics.has(normalizeGeneric(g)),
    /** @param {string} q @param {number} [limit] */
    search(q, limit = 8) {
      const query = norm(q);
      const results = fuse.search(query, { limit: limit * 2 });
      const squashedHits = fuse.search(squash(query), { limit: limit * 2 });
      const seen = new Map();
      for (const r of [...results, ...squashedHits]) {
        const prev = seen.get(r.item.id);
        if (!prev || r.score < prev.score) seen.set(r.item.id, r);
      }
      return [...seen.values()]
        .sort((a, b) => a.score - b.score || a.refIndex - b.refIndex)
        .slice(0, limit)
        .map((r) => strip(r.item));
    },
    /** Exact brand → exact generic → fuzzy best (score ≤ 0.4, i.e. ≥ 0.6 confidence) → null. */
    resolve(name) {
      const n = norm(name);
      const exact = docs.find((d) => norm(d.brand) === n || d._squashed === squash(n));
      if (exact) return strip(exact);
      const gen = docs.find((d) => d._syn.includes(normalizeGeneric(n)));
      if (gen) return strip(gen);
      const [best] = fuse.search(n, { limit: 1 });
      return best && best.score <= 0.4 ? strip(best.item) : null;
    },
    /** @param {string} a @param {string} b */
    pair(a, b) {
      return pairMap.get(pairKey(normalizeGeneric(a), normalizeGeneric(b))) ?? null;
    },
  };
}

/** Load server/data/*.json. */
export async function loadDrugIndex(dir = new URL('../../data/', import.meta.url)) {
  const read = async (f) => JSON.parse(await readFile(new URL(f, dir), 'utf8'));
  const [b, s, p] = await Promise.all([read('brands.json'), read('synonyms.json'), read('ddinter_pairs.json')]);
  return createDrugIndex({ brands: b.brands, synonyms: s.synonyms, pairs: p.pairs });
}
