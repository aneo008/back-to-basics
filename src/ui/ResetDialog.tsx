import { useEffect, useRef, type KeyboardEvent } from 'react';

interface Props {
  onResetSwitches: () => void;
  onResetAll: () => void;
  onCancel: () => void;
}

/** Modal: focuses its first button, traps Tab, closes on Escape or a tap on the scrim. */
export function ResetDialog({ onResetSwitches, onResetAll, onCancel }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('button')?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const buttons = [...ref.current.querySelectorAll('button')];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
    e.preventDefault();
    buttons[next].focus();
  };

  return (
    <div className="scrim" onClick={onCancel}>
      <div
        ref={ref}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <h2 id="reset-title">Reset to defaults?</h2>
        <p>“Reset switches” turns everything back on and keeps your own moves. “Reset everything” also deletes them.</p>
        <button type="button" className="dialog-btn" onClick={onResetSwitches}>Reset switches</button>
        <button type="button" className="dialog-btn dialog-danger" onClick={onResetAll}>Reset everything</button>
        <button type="button" className="dialog-btn dialog-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
