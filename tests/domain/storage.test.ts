import { loadSaved, saveSaved, KEY } from '../../src/domain/storage';
import { DEFAULT_SAVED } from '../../src/domain/defaults';
import type { Saved } from '../../src/domain/types';

function memoryStorage(seed?: string): Storage {
  const m = new Map<string, string>();
  if (seed !== undefined) m.set(KEY, seed);
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

const custom = { id: 'c1', label: 'Spin arm', category: 'body' as const, builtIn: false, enabled: true };

it('uses the b2b:v1 key', () => {
  expect(KEY).toBe('b2b:v1');
});

it('round-trips state', () => {
  const s = memoryStorage();
  const state: Saved = {
    ...DEFAULT_SAVED,
    items: [...DEFAULT_SAVED.items.map((i) => (i.id === 'body:head' ? { ...i, enabled: false } : i)), custom],
    lastTrainer: 'party',
    count: { freestyle: 4, party: 1 },
    partyFilter: 'up',
  };
  saveSaved(state, s);
  expect(loadSaved(s)).toEqual(state);
});

it('stores only id and enabled for built-ins', () => {
  const s = memoryStorage();
  saveSaved(DEFAULT_SAVED, s);
  const raw = JSON.parse(s.getItem(KEY)!);
  expect(raw.builtIns[0]).toEqual({ id: 'energy:zero-flow', enabled: true });
});

it('falls back to defaults on invalid JSON', () => {
  expect(loadSaved(memoryStorage('{not json'))).toEqual(DEFAULT_SAVED);
});

it('falls back to defaults on an unknown version', () => {
  expect(loadSaved(memoryStorage(JSON.stringify({ version: 2 })))).toEqual(DEFAULT_SAVED);
});

it('drops unknown built-ins and restores missing ones enabled', () => {
  const raw = {
    version: 1,
    builtIns: [{ id: 'body:tail', enabled: false }, { id: 'body:head', enabled: false }],
    custom: [custom],
    lastTrainer: 'freestyle', count: { freestyle: 2, party: 3 }, partyFilter: 'all',
  };
  const loaded = loadSaved(memoryStorage(JSON.stringify(raw)));
  expect(loaded.items.find((i) => i.id === 'body:tail')).toBeUndefined();
  expect(loaded.items.find((i) => i.id === 'body:head')!.enabled).toBe(false);
  expect(loaded.items.find((i) => i.id === 'body:chest')!.enabled).toBe(true);
  expect(loaded.items.find((i) => i.id === 'c1')).toEqual(custom);
});

it('clamps a saved count into 1..5 and repairs bad fields', () => {
  const raw = {
    version: 1, builtIns: [], custom: [{ id: 'x' }],
    lastTrainer: 'nope', count: { freestyle: 9, party: -2 }, partyFilter: 'sideways',
  };
  const loaded = loadSaved(memoryStorage(JSON.stringify(raw)));
  expect(loaded.count).toEqual({ freestyle: 5, party: 1 });
  expect(loaded.lastTrainer).toBe('freestyle');
  expect(loaded.partyFilter).toBe('all');
  expect(loaded.items).toEqual(DEFAULT_SAVED.items);
});

it('survives storage that throws (Review Focus 2)', () => {
  const broken = memoryStorage();
  broken.getItem = () => { throw new Error('SecurityError'); };
  broken.setItem = () => { throw new Error('QuotaExceededError'); };
  expect(loadSaved(broken)).toEqual(DEFAULT_SAVED);
  expect(() => saveSaved(DEFAULT_SAVED, broken)).not.toThrow();
});
