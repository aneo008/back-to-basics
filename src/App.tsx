import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useWakeLock } from './hooks/useWakeLock';
import { AppStateProvider, useAppState } from './state/AppState';
import { EditSheet } from './ui/EditSheet';
import { TrainerScreen } from './ui/TrainerScreen';

function Shell() {
  const { state } = useAppState();
  const [sheetOpen, setSheetOpen] = useState(false);
  const reduced = useReducedMotion();
  useWakeLock(!sheetOpen);
  const motionProps = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } };

  return (
    <>
      <TrainerScreen onOpenSettings={() => setSheetOpen(true)} />
      <AnimatePresence>
        {sheetOpen && (
          <motion.div className="sheet-wrap" {...motionProps} transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
            <EditSheet open trainer={state.lastTrainer} onClose={() => setSheetOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <Shell />
    </AppStateProvider>
  );
}
