import { pickN, rollFreestyle, rollParty, type Rng } from '../../src/domain/random';
import { builtInItems } from '../../src/domain/defaults';
import type { Item } from '../../src/domain/types';

function mulberry32(seed: number): Rng {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const only = (items: Item[], category: string, keep: string[]) =>
  items.map((i) => (i.category === category ? { ...i, enabled: keep.includes(i.label) } : i));

describe('pickN', () => {
  it('returns unique elements', () => {
    const r = pickN([1, 2, 3, 4, 5, 6], 4, mulberry32(1));
    expect(new Set(r).size).toBe(4);
  });
  it('returns at most the pool size', () => {
    expect(pickN([1, 2], 5)).toHaveLength(2);
  });
});

describe('rollFreestyle', () => {
  it('rolls distinct body parts from enabled items only', () => {
    const items = only(builtInItems(), 'body', ['Head', 'Chest', 'Hips', 'Legs']);
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i++) {
      const r = rollFreestyle(items, 3, rng);
      if ('blocked' in r) throw new Error('blocked');
      expect(new Set(r.body).size).toBe(3);
      r.body.forEach((b) => expect(['Head', 'Chest', 'Hips', 'Legs']).toContain(b));
      expect(r.shortfall).toEqual([]);
    }
  });

  it('reports a shortfall instead of blanks', () => {
    const items = only(builtInItems(), 'body', ['Head', 'Chest']);
    const r = rollFreestyle(items, 5, mulberry32(3));
    if ('blocked' in r) throw new Error('blocked');
    expect(r.body).toHaveLength(2);
    expect(r.shortfall).toEqual([{ category: 'body', available: 2 }]);
  });

  it('is blocked when a category has nothing enabled', () => {
    const items = only(builtInItems(), 'energy', []);
    expect(rollFreestyle(items, 2)).toEqual({ blocked: ['energy'] });
  });

  it('clamps count to 1..5', () => {
    const r = rollFreestyle(builtInItems(), 9, mulberry32(2));
    if ('blocked' in r) throw new Error('blocked');
    expect(r.body).toHaveLength(5);
    const r0 = rollFreestyle(builtInItems(), 0, mulberry32(2));
    if ('blocked' in r0) throw new Error('blocked');
    expect(r0.body).toHaveLength(1);
  });
});

describe('rollParty', () => {
  it('draws across all categories and groups down, up, others', () => {
    const rng = mulberry32(11);
    const order = ['down', 'up', 'others'];
    for (let i = 0; i < 100; i++) {
      const r = rollParty(builtInItems(), 4, 'all', rng);
      if ('blocked' in r) throw new Error('blocked');
      const cats = r.groups.map((g) => g.category);
      expect([...cats].sort((a, b) => order.indexOf(a) - order.indexOf(b))).toEqual(cats);
      r.groups.forEach((g) => expect(g.moves.length).toBeGreaterThan(0));
      expect(r.groups.reduce((n, g) => n + g.moves.length, 0)).toBe(4);
    }
  });

  it('draws from a single category when filtered', () => {
    const r = rollParty(builtInItems(), 3, 'up', mulberry32(5));
    if ('blocked' in r) throw new Error('blocked');
    expect(r.groups).toHaveLength(1);
    expect(r.groups[0].category).toBe('up');
    expect(r.groups[0].moves).toHaveLength(3);
  });

  it('reports a shortfall for a thin category', () => {
    const items = only(builtInItems(), 'up', ['Gucci', 'Elf']);
    const r = rollParty(items, 5, 'up', mulberry32(5));
    if ('blocked' in r) throw new Error('blocked');
    expect(r.groups[0].moves).toHaveLength(2);
    expect(r.shortfall).toEqual([{ category: 'up', available: 2 }]);
  });

  it('is blocked when the filtered category is empty', () => {
    const items = only(builtInItems(), 'others', []);
    expect(rollParty(items, 2, 'others')).toEqual({ blocked: ['others'] });
  });

  it('never yields blank values', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 200; i++) {
      const r = rollParty(builtInItems(), 5, 'all', rng);
      if ('blocked' in r) throw new Error('blocked');
      r.groups.flatMap((g) => g.moves).forEach((m) => expect(m).toBeTruthy());
    }
  });
});
