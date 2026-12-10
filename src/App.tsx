import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWakeLock } from './hooks/useWakeLock';
import { AppStateProvider, useAppState } from './state/AppState';
import { EditSheet } from './ui/EditSheet';
import { TrainerScreen } from './ui/TrainerScreen';

const SHEET_STATE = { b2bSheet: true };
const isSheetEntry = () => (history.state as { b2bSheet?: boolean } | null)?.b2bSheet === true;

function Shell() {
  const { state } = useAppState();
  const [sheetOpen, setSheetOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  const reduced = useReducedMotion();
  useWakeLock(!sheetOpen);

  const open = () => {
    opener.current = document.activeElement as HTMLElement | null;
    // A history entry for the sheet makes the phone's Back gesture close it instead of the app.
    history.pushState(SHEET_STATE, '');
    setSheetOpen(true);
  };
  const close = useCallback(() => {
    setSheetOpen(false);
    if (isSheetEntry()) history.back();
  }, []);

  useEffect(() => {
    const onPop = () => setSheetOpen(false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, close]);

  // After the sheet closes (and the trainer is no longer inert), put focus back where it was.
  useEffect(() => {
    if (wasOpen.current && !sheetOpen) opener.current?.focus();
    wasOpen.current = sheetOpen;
  }, [sheetOpen]);

  const motionProps = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } };

  return (
    <>
      <TrainerScreen onOpenSettings={open} inert={sheetOpen} />
      <AnimatePresence>
        {sheetOpen && (
          <motion.div className="sheet-wrap" {...motionProps} transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
            <EditSheet open trainer={state.lastTrainer} onClose={close} />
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
