import { KEY } from '../../src/domain/storage';

export function memoryStorage(seed?: string): Storage {
  const m = new Map<string, string>();
  if (seed !== undefined) m.set(KEY, seed);
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}
