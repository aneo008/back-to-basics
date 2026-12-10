import { motion } from 'motion/react';

interface Props {
  label: string;
  count: number;
  onCount: (n: number) => void;
  onRoll: () => void;
}

export function RollBar({ label, count, onCount, onRoll }: Props) {
  return (
    <div className="rollbar">
      <motion.button
        type="button"
        className="roll"
        onClick={onRoll}
        whileTap={{ scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      >
        {label}
      </motion.button>
      <div className="stepper" role="group" aria-label="How many">
        <button type="button" aria-label="Fewer" onClick={() => onCount(count - 1)} disabled={count <= 1}>
          −
        </button>
        <span data-testid="count" aria-live="polite">{count}</span>
        <button type="button" aria-label="More" onClick={() => onCount(count + 1)} disabled={count >= 5}>
          +
        </button>
      </div>
    </div>
  );
}
