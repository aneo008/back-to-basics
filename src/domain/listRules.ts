import { builtInItems } from './defaults';
import type { CategoryId, Item } from './types';

export const MAX_LABEL = 40;

export type RuleError = 'last-enabled' | 'empty' | 'duplicate' | 'too-long' | 'not-custom';
export type RuleResult = { items: Item[]; error?: RuleError };
export type Removed = { item: Item; index: number };

const setEnabled = (items: Item[], pred: (i: Item) => boolean, enabled: (i: Item) => boolean) =>
  items.map((i) => (pred(i) ? { ...i, enabled: enabled(i) } : i));

export function toggle(items: Item[], id: string): RuleResult {
  const target = items.find((i) => i.id === id);
  if (!target) return { items };
  if (target.enabled) {
    const onInCategory = items.filter((i) => i.category === target.category && i.enabled).length;
    if (onInCategory <= 1) return { items, error: 'last-enabled' };
  }
  return { items: setEnabled(items, (i) => i.id === id, (i) => !i.enabled) };
}

export function allOn(items: Item[], category: CategoryId): Item[] {
  return setEnabled(items, (i) => i.category === category, () => true);
}

/** Switches a category off except its first item (display order), which must stay on. */
export function allOff(items: Item[], category: CategoryId): Item[] {
  const first = items.find((i) => i.category === category);
  return setEnabled(items, (i) => i.category === category, (i) => i === first);
}

export function onlyThis(items: Item[], id: string): Item[] {
  const target = items.find((i) => i.id === id);
  if (!target) return items;
  return setEnabled(items, (i) => i.category === target.category, (i) => i.id === id);
}

export function addCustom(
  items: Item[],
  category: CategoryId,
  rawLabel: string,
  makeId: () => string = () => crypto.randomUUID(),
): RuleResult {
  const label = rawLabel.trim();
  if (!label) return { items, error: 'empty' };
  if (label.length > MAX_LABEL) return { items, error: 'too-long' };
  const lower = label.toLowerCase();
  if (items.some((i) => i.category === category && i.label.toLowerCase() === lower)) {
    return { items, error: 'duplicate' };
  }
  return { items: [...items, { id: makeId(), label, category, builtIn: false, enabled: true }] };
}

export function deleteCustom(items: Item[], id: string): RuleResult & { removed?: Removed } {
  const index = items.findIndex((i) => i.id === id);
  if (index < 0) return { items };
  const item = items[index];
  if (item.builtIn) return { items, error: 'not-custom' };
  return { items: items.filter((_, i) => i !== index), removed: { item, index } };
}

export function restore(items: Item[], removed: Removed): Item[] {
  const next = items.slice();
  next.splice(Math.min(removed.index, next.length), 0, removed.item);
  return next;
}

export function resetSwitches(items: Item[]): Item[] {
  return items.map((i) => (i.enabled ? i : { ...i, enabled: true }));
}

export function resetAll(): Item[] {
  return builtInItems();
}
