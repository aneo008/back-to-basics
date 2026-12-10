import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react';
import {
  addCustom, allOff, allOn, deleteCustom, onlyThis, resetAll, resetSwitches, restore, toggle,
  type Removed, type RuleError,
} from '../domain/listRules';
import { loadSaved, saveSaved } from '../domain/storage';
import type { CategoryId, PartyFilter, Saved, Trainer } from '../domain/types';

export type Action =
  | { type: 'setTrainer'; trainer: Trainer }
  | { type: 'setCount'; trainer: Trainer; count: number }
  | { type: 'setPartyFilter'; filter: PartyFilter }
  | { type: 'toggle' | 'onlyThis'; id: string }
  | { type: 'allOn' | 'allOff'; category: CategoryId }
  | { type: 'add'; category: CategoryId; label: string }
  | { type: 'delete'; id: string }
  | { type: 'undoDelete' }
  | { type: 'clearRemoved' }
  | { type: 'resetSwitches' | 'resetAll' };

interface Model {
  saved: Saved;
  lastError?: RuleError;
  lastRemoved?: Removed;
}

const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n) || 1));

function reducer(m: Model, a: Action): Model {
  const s = m.saved;
  const withItems = (items: Saved['items'], extra: Partial<Model> = {}): Model => ({
    saved: { ...s, items }, lastRemoved: m.lastRemoved, ...extra,
  });
  switch (a.type) {
    case 'setTrainer':
      return { ...m, saved: { ...s, lastTrainer: a.trainer }, lastError: undefined };
    case 'setCount':
      return { ...m, saved: { ...s, count: { ...s.count, [a.trainer]: clamp(a.count) } }, lastError: undefined };
    case 'setPartyFilter':
      return { ...m, saved: { ...s, partyFilter: a.filter }, lastError: undefined };
    case 'toggle': {
      const r = toggle(s.items, a.id);
      return r.error ? { ...m, lastError: r.error } : withItems(r.items);
    }
    case 'onlyThis':
      return withItems(onlyThis(s.items, a.id));
    case 'allOn':
      return withItems(allOn(s.items, a.category));
    case 'allOff':
      return withItems(allOff(s.items, a.category));
    case 'add': {
      const r = addCustom(s.items, a.category, a.label);
      return r.error ? { ...m, lastError: r.error } : withItems(r.items);
    }
    case 'delete': {
      const r = deleteCustom(s.items, a.id);
      if (r.error) return { ...m, lastError: r.error };
      return withItems(r.items, { lastRemoved: r.removed });
    }
    case 'undoDelete':
      return m.lastRemoved ? withItems(restore(s.items, m.lastRemoved), { lastRemoved: undefined }) : m;
    case 'clearRemoved':
      return m.lastRemoved ? { ...m, lastRemoved: undefined } : m;
    case 'resetSwitches':
      return withItems(resetSwitches(s.items));
    case 'resetAll':
      return withItems(resetAll(), { lastRemoved: undefined });
  }
}

interface AppStateValue {
  state: Saved;
  dispatch: (a: Action) => void;
  lastError?: RuleError;
  lastRemoved?: Removed;
}

const Ctx = createContext<AppStateValue | null>(null);

export function AppStateProvider({ storage, children }: { storage?: Storage; children: ReactNode }) {
  const [model, dispatch] = useReducer(reducer, storage, (st): Model => ({ saved: loadSaved(st) }));
  useEffect(() => saveSaved(model.saved, storage), [model.saved, storage]);
  return (
    <Ctx.Provider value={{ state: model.saved, dispatch, lastError: model.lastError, lastRemoved: model.lastRemoved }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppState(): AppStateValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used inside <AppStateProvider>');
  return v;
}
