export type Trainer = 'freestyle' | 'party';
export type FreestyleCategory = 'energy' | 'body' | 'height' | 'texture';
export type PartyCategory = 'down' | 'up' | 'others';
export type CategoryId = FreestyleCategory | PartyCategory;
export type PartyFilter = 'all' | PartyCategory;

export interface Item {
  id: string;
  label: string;
  category: CategoryId;
  builtIn: boolean;
  enabled: boolean;
}

export interface Saved {
  version: 1;
  items: Item[];
  lastTrainer: Trainer;
  count: Record<Trainer, number>;
  partyFilter: PartyFilter;
}
