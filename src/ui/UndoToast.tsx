import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Removed } from '../domain/listRules';

export const UNDO_MS = 5000;

/** Shows for UNDO_MS each time a new item is removed. */
export function UndoToast({ removed, onUndo, onExpire }: { removed?: Removed; onUndo: () => void; onExpire: () => void }) {
  const [visible, setVisible] = useState<Removed | undefined>(undefined);

  useEffect(() => {
    setVisible(removed);
    if (!removed) return;
    const t = window.setTimeout(() => {
      setVisible(undefined);
      onExpire();
    }, UNDO_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when a new item is removed
  }, [removed]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="toast"
          role="status"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16, transition: { duration: 0 } }}
        >
          <span>Deleted ‘{visible.item.label}’</span>
          <button
            type="button"
            onClick={() => {
              setVisible(undefined);
              onUndo();
            }}
          >
            Undo
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
