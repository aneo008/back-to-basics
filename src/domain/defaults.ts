import type { CategoryId, Item, Saved, Trainer } from './types';

export const CATEGORIES: Record<CategoryId, { trainer: Trainer; label: string; colorVar: string }> = {
  energy: { trainer: 'freestyle', label: 'Energy', colorVar: '--c-energy' },
  body: { trainer: 'freestyle', label: 'Body', colorVar: '--c-body' },
  height: { trainer: 'freestyle', label: 'Height', colorVar: '--c-height' },
  texture: { trainer: 'freestyle', label: 'Texture', colorVar: '--c-texture' },
  down: { trainer: 'party', label: 'Down Bounce', colorVar: '--c-down' },
  up: { trainer: 'party', label: 'Up Bounce', colorVar: '--c-up' },
  others: { trainer: 'party', label: 'Others', colorVar: '--c-others' },
};

export const CATEGORY_ORDER: Record<Trainer, CategoryId[]> = {
  freestyle: ['energy', 'body', 'height', 'texture'],
  party: ['down', 'up', 'others'],
};

/** Default lists, verbatim from the original app (spec §9). */
const DEFAULT_LABELS: Record<CategoryId, string[]> = {
  energy: ['Zero (flow)', '50%', '100%'],
  body: ['Head', 'Left shoulder', 'Right shoulder', 'Chest', 'LH', 'RH', 'Hips', 'Legs', 'Upper torso'],
  height: ['High', 'Normal', 'B1', 'B2', 'B3'],
  texture: ['Sharp', 'Rebound', 'Stop', 'Hit drag', 'Power', 'Throw', 'Stick'],
  down: [
    'Pas De Bourre', 'Rooftop', 'Bronx', 'Ron De Jon', 'Bus stop', 'Cabbage Patch / Reebok', 'Roger rabbit',
    'Dougie', 'Running Man', 'Steve Martin', 'Bk bounce', 'Smurf', 'Butterfly', 'Monastery', 'Robocop',
    'Walk it out', 'Milly rock', 'Charleston', 'Wop', 'Watergate', 'Soul Bounce', 'Naenae', 'Carlton',
    'Juju on the beat', 'shmoney', 'Fila', 'Humpty Dance', 'Wu Tang',
  ],
  up: [
    'Bart simpson', 'Gucci', 'Shamrock', 'Happy feet', 'Alt stomp', 'Kriss Kross (rev bk)', 'Pepper seed',
    'Elf', 'Bicycle', 'Clock Step', 'TLC', 'Kick and twist', 'Janet Jackson', 'Loose Legs', 'Farmer',
  ],
  others: [
    '2 Steps', 'LA Walk', 'Jacking', 'Reject', 'Harlem shake', 'Party machine', 'SpongeBob (rev pm)',
    'Washing Machine', 'Camel Walk', 'Crab walk', 'Backpack kid / floss', 'WOAH', 'Hit em folk',
    'Stanky legs', 'Hit the quan', 'James brown (crab)', 'Superman', 'Side Candy', 'C Walk', 'Leo walk',
  ],
};

export function slug(category: CategoryId, label: string): string {
  const s = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${category}:${s}`;
}

export function builtInItems(): Item[] {
  return (Object.keys(DEFAULT_LABELS) as CategoryId[]).flatMap((category) =>
    DEFAULT_LABELS[category].map((label) => ({
      id: slug(category, label),
      label,
      category,
      builtIn: true,
      enabled: true,
    })),
  );
}

export const DEFAULT_SAVED: Saved = {
  version: 1,
  items: builtInItems(),
  lastTrainer: 'freestyle',
  count: { freestyle: 2, party: 3 },
  partyFilter: 'all',
};
