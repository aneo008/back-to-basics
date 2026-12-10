import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORIES, CATEGORY_ORDER } from '../domain/defaults';
import { addCustom, MAX_LABEL, type RuleError } from '../domain/listRules';
import type { CategoryId, Trainer } from '../domain/types';
import { useAppState } from '../state/AppState';
import { ItemRow } from './ItemRow';
import { ResetDialog } from './ResetDialog';
import { UndoToast } from './UndoToast';

const MENU_SCROLL_CLOSE_PX = 24;

const ADD_ERRORS: Partial<Record<RuleError, string>> = {
  empty: "Can't be empty",
  duplicate: 'Already in this list',
  'too-long': `${MAX_LABEL} characters max`,
};

interface MenuProps {
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
}

function CategorySection({ category, openMenu, setOpenMenu }: { category: CategoryId } & MenuProps) {
  const { state, dispatch } = useAppState();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const [hint, setHint] = useState(false);
  const items = state.items.filter((i) => i.category === category);
  const on = items.filter((i) => i.enabled).length;
  const label = CATEGORIES[category].label;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const r = addCustom(state.items, category, draft, () => 'probe');
    if (r.error) return setError(ADD_ERRORS[r.error]);
    dispatch({ type: 'add', category, label: draft });
    setDraft('');
    setError(undefined);
  };

  return (
    <section className="cat" aria-label={label} style={{ ['--cat' as string]: `var(${CATEGORIES[category].colorVar})` }}>
      <div className="cat-head">
        <h3>{label} ({on} of {items.length} on)</h3>
        <div className="cat-actions">
          <button type="button" onClick={() => { setHint(false); dispatch({ type: 'allOn', category }); }}>All on</button>
          <button type="button" onClick={() => { setHint(true); dispatch({ type: 'allOff', category }); }}>All off</button>
        </div>
      </div>
      {hint && <p className="hint">Keep at least one on</p>}
      <ul className="rows">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            isLastOn={item.enabled && on === 1}
            menuOpen={openMenu === item.id}
            onMenu={(open) => setOpenMenu(open ? item.id : null)}
            onToggle={() => { setHint(false); dispatch({ type: 'toggle', id: item.id }); }}
            onOnlyThis={() => dispatch({ type: 'onlyThis', id: item.id })}
            onDelete={() => dispatch({ type: 'delete', id: item.id })}
            onBlocked={() => setHint(true)}
          />
        ))}
      </ul>
      <form className="add" onSubmit={add}>
        <input
          type="text"
          aria-label={`Add to ${label}`}
          placeholder={`+ add to ${label}…`}
          maxLength={MAX_LABEL}
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setError(undefined); }}
          enterKeyHint="done"
        />
        <button type="submit" aria-label={`Save to ${label}`}>+</button>
      </form>
      {error && <p className="field-error" role="alert">{error}</p>}
    </section>
  );
}

interface Props {
  open: boolean;
  trainer: Trainer;
  onClose: () => void;
}

export function EditSheet({ open, trainer, onClose }: Props) {
  const { dispatch, lastRemoved } = useAppState();
  const [tab, setTab] = useState<Trainer>(trainer);
  const [resetting, setResetting] = useState(false);
  const [openMenu, setOpenMenuState] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const menuScrollTop = useRef(0);
  const setOpenMenu = useCallback((id: string | null) => {
    menuScrollTop.current = bodyRef.current?.scrollTop ?? 0;
    setOpenMenuState(id);
  }, []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const wasResetting = useRef(false);

  // Focus Close on open; when the sheet goes away, an un-acted undo goes with it.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    return () => dispatch({ type: 'clearRemoved' });
  }, [open, dispatch]);

  // Return focus to "Reset to defaults" when its dialog closes.
  useEffect(() => {
    if (wasResetting.current && !resetting) resetRef.current?.focus();
    wasResetting.current = resetting;
  }, [resetting]);

  if (!open) return null;

  return (
    <div className="sheet" role="region" aria-label="Edit lists">
      <header className="sheet-head">
        <button ref={closeRef} type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path fill="currentColor" d="M14.7 5.3a1 1 0 0 1 0 1.4L9.4 12l5.3 5.3a1 1 0 0 1-1.4 1.4l-6-6a1 1 0 0 1 0-1.4l6-6a1 1 0 0 1 1.4 0Z" />
          </svg>
        </button>
        <h2>Edit lists</h2>
        <div className="switch" role="group" aria-label="Lists for">
          {(['freestyle', 'party'] as Trainer[]).map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t === 'freestyle' ? 'Freestyle' : 'Party'}
            </button>
          ))}
        </div>
      </header>
      <div
        ref={bodyRef}
        className="sheet-body"
        onScroll={(e) => {
          // Close only on a real scroll: opening or focusing the menu may nudge the list a few pixels.
          if (openMenu && Math.abs(e.currentTarget.scrollTop - menuScrollTop.current) > MENU_SCROLL_CLOSE_PX) setOpenMenu(null);
        }}
      >
        {CATEGORY_ORDER[tab].map((c) => (
          <CategorySection key={c} category={c} openMenu={openMenu} setOpenMenu={setOpenMenu} />
        ))}
        <button ref={resetRef} type="button" className="reset" onClick={() => setResetting(true)}>Reset to defaults</button>
      </div>
      <UndoToast
        removed={lastRemoved}
        onUndo={() => dispatch({ type: 'undoDelete' })}
        onExpire={() => dispatch({ type: 'clearRemoved' })}
      />
      {resetting && (
        <ResetDialog
          onResetSwitches={() => { dispatch({ type: 'resetSwitches' }); setResetting(false); }}
          onResetAll={() => { dispatch({ type: 'resetAll' }); setResetting(false); }}
          onCancel={() => setResetting(false)}
        />
      )}
    </div>
  );
}
