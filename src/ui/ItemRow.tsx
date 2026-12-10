import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Item } from '../domain/types';

interface Props {
  item: Item;
  isLastOn: boolean;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
  onToggle: () => void;
  onOnlyThis: () => void;
  onDelete: () => void;
  onBlocked: () => void;
}

const LONG_PRESS_MS = 500;

export function ItemRow({ item, isLastOn, menuOpen, onMenu, onToggle, onOnlyThis, onDelete, onBlocked }: Props) {
  const [shake, setShake] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  // While open: focus the menu, close on a tap anywhere outside it.
  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !moreRef.current?.contains(t)) onMenu(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [menuOpen, onMenu]);

  const toggle = () => {
    if (item.enabled && isLastOn) {
      setShake((n) => n + 1);
      onBlocked();
      return;
    }
    onToggle();
  };
  // Long-press lives on the label only, so it can never click through to a button.
  const startPress = () => {
    timer.current = window.setTimeout(() => onMenu(true), LONG_PRESS_MS);
  };
  const endPress = () => window.clearTimeout(timer.current);
  const closeMenu = () => {
    onMenu(false);
    moreRef.current?.focus();
  };

  return (
    <motion.li
      className={`row${item.enabled ? '' : ' row-off'}`}
      animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
      transition={{ duration: 0.35 }}
      key={shake}
    >
      <span
        className="row-label"
        onPointerDown={startPress}
        onPointerUp={endPress}
        onPointerLeave={endPress}
        onPointerCancel={endPress}
        onContextMenu={(e) => e.preventDefault()}
      >
        {item.label}
      </span>
      {!item.builtIn && (
        <button type="button" className="row-delete" aria-label={`Delete ${item.label}`} onClick={onDelete}>
          ✕
        </button>
      )}
      <button
        ref={moreRef}
        type="button"
        className="row-more"
        aria-label={`More for ${item.label}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => onMenu(!menuOpen)}
      >
        ⋯
      </button>
      <button type="button" role="switch" aria-checked={item.enabled} aria-label={item.label} className="toggle" onClick={toggle}>
        <span className="toggle-knob" />
      </button>
      {menuOpen && (
        <div
          ref={menuRef}
          className="row-menu"
          role="menu"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              closeMenu();
            }
          }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onMenu(false);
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
