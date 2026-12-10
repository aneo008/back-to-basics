interface Props {
  onResetSwitches: () => void;
  onResetAll: () => void;
  onCancel: () => void;
}

export function ResetDialog({ onResetSwitches, onResetAll, onCancel }: Props) {
  return (
    <div className="scrim" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="reset-title">Reset to defaults?</h2>
        <p>“Reset switches” turns everything back on and keeps your own moves. “Reset everything” also deletes them.</p>
        <button type="button" className="dialog-btn" onClick={onResetSwitches}>Reset switches</button>
        <button type="button" className="dialog-btn dialog-danger" onClick={onResetAll}>Reset everything</button>
        <button type="button" className="dialog-btn dialog-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
