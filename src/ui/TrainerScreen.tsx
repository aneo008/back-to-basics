import { useState } from 'react';
import { CATEGORIES, CATEGORY_ORDER } from '../domain/defaults';
import { cryptoRng, rollFreestyle, rollParty, type Rng, type Shortfall } from '../domain/random';
import type { CategoryId, PartyFilter, Trainer } from '../domain/types';
import { useAppState } from '../state/AppState';
import { Logo } from './Logo';
import { ResultList, type ShownResult } from './ResultList';
import { RollBar } from './RollBar';

const CHIPS: { filter: PartyFilter; label: string }[] = [
  { filter: 'all', label: 'ALL' },
  { filter: 'down', label: 'DOWN' },
  { filter: 'up', label: 'UP' },
  { filter: 'others', label: 'OTHERS' },
];

interface Props {
  onOpenSettings: () => void;
  rng?: Rng;
  /** True while the edit sheet covers the trainer. */
  inert?: boolean;
}

export function TrainerScreen({ onOpenSettings, rng = cryptoRng, inert = false }: Props) {
  const { state, dispatch } = useAppState();
  const trainer = state.lastTrainer;
  const count = state.count[trainer];
  const [shown, setShown] = useState<Partial<Record<Trainer, { result: ShownResult; shortfall: Shortfall[]; size: number }>>>({});
  const [rollId, setRollId] = useState(0);

  const needed: CategoryId[] =
    trainer === 'freestyle' ? CATEGORY_ORDER.freestyle : state.partyFilter === 'all' ? CATEGORY_ORDER.party : [state.partyFilter];
  const available = (c: CategoryId) => state.items.some((i) => i.category === c && i.enabled);
  const blocked = trainer === 'freestyle' ? !needed.every(available) : !needed.some(available);

  const roll = () => {
    const r =
      trainer === 'freestyle' ? rollFreestyle(state.items, count, rng) : rollParty(state.items, count, state.partyFilter, rng);
    if ('blocked' in r) return onOpenSettings();
    const result: ShownResult =
      'groups' in r ? { kind: 'party', result: r } : { kind: 'freestyle', result: r };
    setShown((s) => ({ ...s, [trainer]: { result, shortfall: r.shortfall, size: count } }));
    setRollId((n) => n + 1);
  };

  const current = shown[trainer];
  return (
    <div className="trainer" inert={inert}>
      <img className="dancer" src={`${import.meta.env.BASE_URL}art/dancer.png`} alt="" aria-hidden="true" />
      <header className="top">
        <Logo />
        <button type="button" className="icon-btn" aria-label="Edit lists" onClick={onOpenSettings}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path fill="currentColor" d="M4 7h10a3 3 0 1 0 0-2H4a1 1 0 0 0 0 2Zm13-2a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM20 17H10a3 3 0 1 0 0 2h10a1 1 0 0 0 0-2ZM7 19a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
          </svg>
        </button>
      </header>

      <div className="switch" role="group" aria-label="Trainer">
        {(['freestyle', 'party'] as Trainer[]).map((t) => (
          <button key={t} type="button" aria-pressed={trainer === t} onClick={() => dispatch({ type: 'setTrainer', trainer: t })}>
            {t === 'freestyle' ? 'Freestyle' : 'Party'}
          </button>
        ))}
      </div>

      {trainer === 'party' && (
        <div className="chips" role="group" aria-label="Category">
          {CHIPS.map((c) => (
            <button
              key={c.filter}
              type="button"
              className="chip"
              aria-pressed={state.partyFilter === c.filter}
              onClick={() => dispatch({ type: 'setPartyFilter', filter: c.filter })}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      <section className="stage" aria-live="polite">
        {current ? (
          <ResultList shown={current.result} rollId={rollId} size={current.size} />
        ) : (
          <p className="empty">Tap roll to get your first prompt</p>
        )}
      </section>

      {current && current.shortfall.length > 0 && (
        <p className="notice">
          {current.shortfall.map((s) => `Only ${s.available} on in ${CATEGORIES[s.category].label}`).join(' · ')}
        </p>
      )}

      {blocked ? (
        <div className="rollbar">
          <button type="button" className="roll roll-blocked" onClick={onOpenSettings}>
            Turn some moves on
          </button>
        </div>
      ) : (
        <RollBar
          label={current ? 'ROLL AGAIN' : 'ROLL'}
          count={count}
          onCount={(n) => dispatch({ type: 'setCount', trainer, count: n })}
          onRoll={roll}
        />
      )}
    </div>
  );
}
