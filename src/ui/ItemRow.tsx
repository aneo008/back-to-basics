import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import type { Item } from '../domain/types';

interface Props {
  item: Item;
  isLastOn: boolean;
  onToggle: () => void;
  onOnlyThis: () => void;
  onDelete: () => void;
  onBlocked: () => void;
}

const LONG_PRESS_MS = 500;

export function ItemRow({ item, isLastOn, onToggle, onOnlyThis, onDelete, onBlocked }: Props) {
  const [menu, setMenu] = useState(false);
  const [shake, setShake] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const toggle = () => {
    if (item.enabled && isLastOn) {
      setShake((n) => n + 1);
      onBlocked();
      return;
    }
    onToggle();
  };
  const startPress = () => {
    timer.current = window.setTimeout(() => setMenu(true), LONG_PRESS_MS);
  };
  const endPress = () => window.clearTimeout(timer.current);

  return (
    <motion.li
      className={`row${item.enabled ? '' : ' row-off'}`}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
      transition={{ duration: 0.35 }}
      key={shake}
      onPointerDown={startPress}
      onPointerUp={endPress}
      onPointerLeave={endPress}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="row-label">{item.label}</span>
      {!item.builtIn && (
        <button type="button" className="row-delete" aria-label={`Delete ${item.label}`} onClick={onDelete}>
          ✕
        </button>
      )}
      <button type="button" className="row-more" aria-label={`More for ${item.label}`} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
        ⋯
      </button>
      <button type="button" role="switch" aria-checked={item.enabled} aria-label={item.label} className="toggle" onClick={toggle}>
        <span className="toggle-knob" />
      </button>
      {menu && (
        <div className="row-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false);
              onOnlyThis();
            }}
          >
            Only this on
          </button>
        </div>
      )}
    </motion.li>
  );
}
