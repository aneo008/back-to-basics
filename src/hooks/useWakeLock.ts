import { useEffect } from 'react';

interface Sentinel {
  release: () => Promise<void>;
}
type WakeLockNav = Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Sentinel> } };

/** Keeps the screen awake while `active`. Silently does nothing where unsupported or refused. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    const wl = (navigator as WakeLockNav).wakeLock;
    if (!active || !wl) return;
    let sentinel: Sentinel | undefined;
    let cancelled = false;

    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const s = await wl.request('screen');
        if (cancelled) void s.release().catch(() => {});
        else sentinel = s;
      } catch {
        // Refused (low battery, not focused) or unsupported: nothing to do.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };

    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => {});
    };
  }, [active]);
}
