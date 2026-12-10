import { CATEGORIES, DEFAULT_SAVED, builtInItems } from './defaults';
import { MAX_LABEL } from './listRules';
import type { CategoryId, Item, PartyFilter, Saved, Trainer } from './types';

export const KEY = 'b2b:v1';

interface Stored {
  version: 1;
  builtIns: { id: string; enabled: boolean }[];
  custom: Item[];
  lastTrainer: Trainer;
  count: Record<Trainer, number>;
  partyFilter: PartyFilter;
}

const TRAINERS: Trainer[] = ['freestyle', 'party'];
const FILTERS: PartyFilter[] = ['all', 'down', 'up', 'others'];

const getStorage = (storage?: Storage): Storage | undefined => {
  try {
    return storage ?? globalThis.localStorage;
  } catch {
    return undefined;
  }
};

const clampCount = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(5, Math.max(1, Math.round(v))) : fallback;

const isCustom = (v: unknown): v is Item => {
  const i = v as Item;
  return (
    !!i && typeof i.id === 'string' && typeof i.label === 'string' &&
    i.label.trim().length > 0 && i.label.length <= MAX_LABEL &&
    typeof i.category === 'string' && i.category in CATEGORIES &&
    i.builtIn === false && typeof i.enabled === 'boolean'
  );
};

export function loadSaved(storage?: Storage): Saved {
  let raw: Partial<Stored>;
  try {
    const text = getStorage(storage)?.getItem(KEY);
    if (!text) return DEFAULT_SAVED;
    raw = JSON.parse(text);
  } catch {
    return DEFAULT_SAVED;
  }
  if (!raw || raw.version !== 1) return DEFAULT_SAVED;

  const states = new Map<string, boolean>();
  if (Array.isArray(raw.builtIns)) {
    for (const b of raw.builtIns) if (b && typeof b.enabled === 'boolean') states.set(b.id, b.enabled);
  }
  const builtIns = builtInItems().map((i) => (states.has(i.id) ? { ...i, enabled: states.get(i.id)! } : i));
  const custom = Array.isArray(raw.custom)
    ? raw.custom.filter(isCustom).map(({ id, label, category, enabled }) => ({
        id, label, category: category as CategoryId, builtIn: false, enabled,
      }))
    : [];

  return {
    version: 1,
    items: [...builtIns, ...custom],
    lastTrainer: TRAINERS.includes(raw.lastTrainer as Trainer) ? (raw.lastTrainer as Trainer) : DEFAULT_SAVED.lastTrainer,
    count: {
      freestyle: clampCount(raw.count?.freestyle, DEFAULT_SAVED.count.freestyle),
      party: clampCount(raw.count?.party, DEFAULT_SAVED.count.party),
    },
    partyFilter: FILTERS.includes(raw.partyFilter as PartyFilter) ? (raw.partyFilter as PartyFilter) : DEFAULT_SAVED.partyFilter,
  };
}

export function saveSaved(s: Saved, storage?: Storage): void {
  const stored: Stored = {
    version: 1,
    builtIns: s.items.filter((i) => i.builtIn).map(({ id, enabled }) => ({ id, enabled })),
    custom: s.items.filter((i) => !i.builtIn),
    lastTrainer: s.lastTrainer,
    count: s.count,
    partyFilter: s.partyFilter,
  };
  try {
    getStorage(storage)?.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage full or unavailable (e.g. private mode): keep working in memory.
  }
}
