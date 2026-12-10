import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { AppStateProvider, useAppState } from '../../src/state/AppState';
import { KEY } from '../../src/domain/storage';
import { memoryStorage } from '../helpers/memoryStorage';

function setup(storage = memoryStorage()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppStateProvider storage={storage}>{children}</AppStateProvider>
  );
  return { storage, ...renderHook(() => useAppState(), { wrapper }) };
}

it('clamps setCount into 1..5', () => {
  const { result } = setup();
  act(() => result.current.dispatch({ type: 'setCount', trainer: 'party', count: 0 }));
  expect(result.current.state.count.party).toBe(1);
  act(() => result.current.dispatch({ type: 'setCount', trainer: 'party', count: 7 }));
  expect(result.current.state.count.party).toBe(5);
});

it('persists a toggle to storage', () => {
  const { result, storage } = setup();
  act(() => result.current.dispatch({ type: 'toggle', id: 'body:head' }));
  const raw = JSON.parse(storage.getItem(KEY)!);
  expect(raw.builtIns.find((b: { id: string }) => b.id === 'body:head').enabled).toBe(false);
});

it('restores a deleted custom item on undo', () => {
  const { result } = setup();
  act(() => result.current.dispatch({ type: 'add', category: 'body', label: 'Spin arm' }));
  const id = result.current.state.items.find((i) => i.label === 'Spin arm')!.id;
  act(() => result.current.dispatch({ type: 'delete', id }));
  expect(result.current.state.items.some((i) => i.id === id)).toBe(false);
  expect(result.current.lastRemoved?.item.label).toBe('Spin arm');
  act(() => result.current.dispatch({ type: 'undoDelete' }));
  expect(result.current.state.items.some((i) => i.id === id)).toBe(true);
});

it('reports last-enabled and leaves state unchanged', () => {
  const { result } = setup();
  act(() => result.current.dispatch({ type: 'onlyThis', id: 'energy:100' }));
  const before = result.current.state;
  act(() => result.current.dispatch({ type: 'toggle', id: 'energy:100' }));
  expect(result.current.lastError).toBe('last-enabled');
  expect(result.current.state.items).toEqual(before.items);
});

it('clears lastError on the next successful action', () => {
  const { result } = setup();
  act(() => result.current.dispatch({ type: 'add', category: 'body', label: '' }));
  expect(result.current.lastError).toBe('empty');
  act(() => result.current.dispatch({ type: 'setTrainer', trainer: 'party' }));
  expect(result.current.lastError).toBeUndefined();
  expect(result.current.state.lastTrainer).toBe('party');
});

it('loads saved state on mount', () => {
  const s = memoryStorage();
  const first = setup(s);
  act(() => first.result.current.dispatch({ type: 'setPartyFilter', filter: 'up' }));
  first.unmount();
  const second = setup(s);
  expect(second.result.current.state.partyFilter).toBe('up');
});
