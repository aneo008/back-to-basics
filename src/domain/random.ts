import type { CategoryId, FreestyleCategory, Item, PartyCategory, PartyFilter } from './types';

/** Returns a float in [0, 1). */
export type Rng = () => number;

export const cryptoRng: Rng = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
};

export interface Shortfall {
  category: CategoryId;
  available: number;
}

export interface FreestyleResult {
  energy: string;
  body: string[];
  height: string;
  texture: string;
  shortfall: Shortfall[];
}

export interface PartyResult {
  groups: { category: PartyCategory; moves: string[] }[];
  shortfall: Shortfall[];
}

export type Blocked = { blocked: CategoryId[] };

const clampCount = (n: number) => Math.min(5, Math.max(1, Math.round(n) || 1));

/** Fisher–Yates partial shuffle: n distinct elements, at most pool.length. */
export function pickN<T>(pool: T[], n: number, rng: Rng = cryptoRng): T[] {
  const a = pool.slice();
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k);
}

const enabledLabels = (items: Item[], category: CategoryId) =>
  items.filter((i) => i.category === category && i.enabled).map((i) => i.label);

export function rollFreestyle(items: Item[], count: number, rng: Rng = cryptoRng): FreestyleResult | Blocked {
  const cats: FreestyleCategory[] = ['energy', 'body', 'height', 'texture'];
  const pools = Object.fromEntries(cats.map((c) => [c, enabledLabels(items, c)])) as Record<FreestyleCategory, string[]>;
  const blocked = cats.filter((c) => pools[c].length === 0);
  if (blocked.length) return { blocked };

  const n = clampCount(count);
  const shortfall: Shortfall[] = pools.body.length < n ? [{ category: 'body', available: pools.body.length }] : [];
  return {
    energy: pickN(pools.energy, 1, rng)[0],
    body: pickN(pools.body, n, rng),
    height: pickN(pools.height, 1, rng)[0],
    texture: pickN(pools.texture, 1, rng)[0],
    shortfall,
  };
}

const PARTY_ORDER: PartyCategory[] = ['down', 'up', 'others'];

export function rollParty(items: Item[], count: number, filter: PartyFilter, rng: Rng = cryptoRng): PartyResult | Blocked {
  const cats = filter === 'all' ? PARTY_ORDER : [filter];
  const pool = items.filter((i) => i.enabled && (cats as CategoryId[]).includes(i.category));
  if (pool.length === 0) return { blocked: cats };

  const n = clampCount(count);
  const picked = pickN(pool, n, rng);
  const groups = PARTY_ORDER.map((category) => ({
    category,
    moves: picked.filter((i) => i.category === category).map((i) => i.label),
  })).filter((g) => g.moves.length > 0);
  const shortfall: Shortfall[] =
    filter !== 'all' && pool.length < n ? [{ category: filter, available: pool.length }] : [];
  return { groups, shortfall };
}
