import { motion, useReducedMotion, type Variants } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';
import { CATEGORIES } from '../domain/defaults';
import type { FreestyleResult, PartyResult } from '../domain/random';
import type { CategoryId } from '../domain/types';

export type ShownResult = { kind: 'freestyle'; result: FreestyleResult } | { kind: 'party'; result: PartyResult };

const STAGGER = 0.07;
const FIT_STEP = 0.06;
const FIT_MIN = 0.4;

/** Shrinks the result type (CSS var --fit) until the list fits its stage; re-fits when the stage resizes. */
function useFitToStage(ref: React.RefObject<HTMLDivElement | null>, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = ref.current;
    const stage = el?.parentElement;
    if (!el || !stage) return;
    const fit = () => {
      let f = 1;
      el.style.setProperty('--fit', String(f));
      while (el.scrollHeight > stage.clientHeight && f > FIT_MIN) {
        f = Math.max(FIT_MIN, f - FIT_STEP);
        el.style.setProperty('--fit', String(f));
      }
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function useVariants(): { list: Variants; row: Variants } {
  const reduced = useReducedMotion();
  if (reduced) {
    return {
      list: { hidden: {}, shown: {} },
      row: { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: 0.15 } } },
    };
  }
  return {
    list: { hidden: {}, shown: { transition: { staggerChildren: STAGGER } } },
    row: {
      hidden: { opacity: 0, scale: 1.06, filter: 'blur(6px)' },
      shown: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] } },
    },
  };
}

function Row({ category, values, label, variants }: { category: CategoryId; values: string[]; label?: string; variants: Variants }) {
  return (
    <motion.div className="result" variants={variants} style={{ ['--cat' as string]: `var(${CATEGORIES[category].colorVar})` }}>
      <div className="result-label">{label ?? CATEGORIES[category].label}</div>
      {values.map((v) => (
        <div className="result-value" key={v}>{v}</div>
      ))}
    </motion.div>
  );
}

/** Rows within one result stagger in; a new rollId replaces the old result at once (no exit animation). */
export function ResultList({ shown, rollId, size }: { shown: ShownResult; rollId: number; size: number }) {
  const { list, row } = useVariants();
  const ref = useRef<HTMLDivElement>(null);
  useFitToStage(ref, [rollId, size]);
  const rows =
    shown.kind === 'freestyle'
      ? [
          <Row key="energy" category="energy" values={[shown.result.energy]} variants={row} />,
          <Row key="body" category="body" values={shown.result.body} variants={row} />,
          <Row key="height" category="height" values={[shown.result.height]} variants={row} />,
          <Row key="texture" category="texture" values={[shown.result.texture]} variants={row} />,
        ]
      : shown.result.groups.map((g) => <Row key={g.category} category={g.category} values={g.moves} variants={row} />);
  return (
    <motion.div ref={ref} key={rollId} className="results" data-testid="results" data-size={size} variants={list} initial="hidden" animate="shown">
      {rows}
    </motion.div>
  );
}
