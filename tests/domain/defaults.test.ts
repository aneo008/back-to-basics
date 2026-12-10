import { builtInItems, DEFAULT_SAVED, CATEGORY_ORDER, CATEGORIES, slug } from '../../src/domain/defaults';
import type { CategoryId } from '../../src/domain/types';

const items = builtInItems();
const count = (c: CategoryId) => items.filter((i) => i.category === c).length;

it('has the original category sizes', () => {
  expect([count('energy'), count('body'), count('height'), count('texture')]).toEqual([3, 9, 5, 7]);
  expect([count('down'), count('up'), count('others')]).toEqual([28, 15, 20]);
});

it('gives every built-in a unique id', () => {
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
});

it('keeps original labels verbatim', () => {
  const labels = items.map((i) => i.label);
  for (const l of ['James brown (crab)', 'shmoney', 'Zero (flow)', 'Upper torso']) {
    expect(labels).toContain(l);
  }
});

it('marks every built-in as built-in and enabled', () => {
  expect(items.every((i) => i.builtIn && i.enabled)).toBe(true);
});

it('slugs ids by category and label', () => {
  expect(slug('body', 'Left shoulder')).toBe('body:left-shoulder');
  expect(slug('others', 'James brown (crab)')).toBe('others:james-brown-crab');
});

it('has the spec defaults', () => {
  expect(DEFAULT_SAVED.count).toEqual({ freestyle: 2, party: 3 });
  expect(DEFAULT_SAVED.lastTrainer).toBe('freestyle');
  expect(DEFAULT_SAVED.partyFilter).toBe('all');
  expect(DEFAULT_SAVED.version).toBe(1);
});

it('orders categories as the spec lists them', () => {
  expect(CATEGORY_ORDER.freestyle).toEqual(['energy', 'body', 'height', 'texture']);
  expect(CATEGORY_ORDER.party).toEqual(['down', 'up', 'others']);
  expect(CATEGORIES.down.label).toBe('Down Bounce');
});
