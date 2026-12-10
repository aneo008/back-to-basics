import {
  toggle, allOn, allOff, onlyThis, addCustom, deleteCustom, restore, resetSwitches, resetAll,
} from '../../src/domain/listRules';
import { builtInItems } from '../../src/domain/defaults';
import type { Item } from '../../src/domain/types';

const base = () => builtInItems();
const onCount = (items: Item[], c: string) => items.filter((i) => i.category === c && i.enabled).length;
let n = 0;
const makeId = () => `custom-${++n}`;

describe('toggle', () => {
  it('switches an item off and back on', () => {
    const off = toggle(base(), 'body:head');
    expect(off.error).toBeUndefined();
    expect(off.items.find((i) => i.id === 'body:head')!.enabled).toBe(false);
    expect(toggle(off.items, 'body:head').items.find((i) => i.id === 'body:head')!.enabled).toBe(true);
  });

  it('refuses to switch off the last enabled item in a category', () => {
    let items = base();
    items = toggle(items, 'energy:zero-flow').items;
    items = toggle(items, 'energy:50').items;
    const r = toggle(items, 'energy:100');
    expect(r.error).toBe('last-enabled');
    expect(onCount(r.items, 'energy')).toBe(1);
  });
});

it('allOff leaves exactly the first item on', () => {
  const items = allOff(base(), 'body');
  expect(onCount(items, 'body')).toBe(1);
  expect(items.find((i) => i.id === 'body:head')!.enabled).toBe(true);
});

it('allOn switches a whole category back on', () => {
  expect(onCount(allOn(allOff(base(), 'body'), 'body'), 'body')).toBe(9);
});

it('onlyThis leaves just that item on in its category', () => {
  const items = onlyThis(base(), 'body:hips');
  expect(onCount(items, 'body')).toBe(1);
  expect(items.find((i) => i.id === 'body:hips')!.enabled).toBe(true);
  expect(onCount(items, 'texture')).toBe(7);
});

describe('addCustom', () => {
  it('adds a trimmed, enabled custom item', () => {
    const r = addCustom(base(), 'body', '  Spin arm ', makeId);
    const added = r.items.find((i) => i.label === 'Spin arm')!;
    expect(added).toMatchObject({ category: 'body', builtIn: false, enabled: true });
  });
  it('rejects empty input', () => {
    expect(addCustom(base(), 'body', '   ', makeId).error).toBe('empty');
  });
  it('rejects case-insensitive duplicates in the same category', () => {
    expect(addCustom(base(), 'body', 'chest', makeId).error).toBe('duplicate');
  });
  it('rejects labels over 40 characters', () => {
    expect(addCustom(base(), 'body', 'x'.repeat(41), makeId).error).toBe('too-long');
    expect(addCustom(base(), 'body', 'x'.repeat(40), makeId).error).toBeUndefined();
  });
  it('allows the same name in two categories (original bug 3)', () => {
    let items = addCustom(base(), 'body', 'Spin arm', makeId).items;
    items = addCustom(items, 'texture', 'Spin arm', makeId).items;
    const spins = items.filter((i) => i.label === 'Spin arm');
    expect(spins).toHaveLength(2);
    const afterDelete = deleteCustom(items, spins[0].id).items;
    expect(afterDelete.filter((i) => i.label === 'Spin arm')).toEqual([spins[1]]);
  });
});

describe('deleteCustom', () => {
  it('refuses to delete built-ins (original bugs 1 and 2)', () => {
    expect(deleteCustom(base(), 'body:head').error).toBe('not-custom');
    expect(deleteCustom(base(), 'others:james-brown-crab').error).toBe('not-custom');
  });
  it('can be undone with restore', () => {
    const items = addCustom(base(), 'body', 'Spin arm', makeId).items;
    const id = items.find((i) => i.label === 'Spin arm')!.id;
    const r = deleteCustom(items, id);
    expect(r.items).toHaveLength(items.length - 1);
    expect(restore(r.items, r.removed!)).toEqual(items);
  });
});

it('resetSwitches turns everything on and keeps custom items', () => {
  let items = addCustom(base(), 'body', 'Spin arm', makeId).items;
  items = allOff(items, 'body');
  items = resetSwitches(items);
  expect(items.every((i) => i.enabled)).toBe(true);
  expect(items.some((i) => i.label === 'Spin arm')).toBe(true);
});

it('resetAll returns only the built-ins', () => {
  expect(resetAll()).toEqual(builtInItems());
});
