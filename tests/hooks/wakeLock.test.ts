import { act, renderHook, waitFor } from '@testing-library/react';
import { useWakeLock } from '../../src/hooks/useWakeLock';

const nav = navigator as unknown as { wakeLock?: unknown };

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  delete nav.wakeLock;
  setVisibility('visible');
  vi.restoreAllMocks();
});

it('does nothing when the browser has no wake lock', () => {
  delete nav.wakeLock;
  expect(() => renderHook(() => useWakeLock(true))).not.toThrow();
});

it('stays quiet when the request is refused (Review Focus 5)', async () => {
  const request = vi.fn().mockRejectedValue(new DOMException('Low battery', 'NotAllowedError'));
  nav.wakeLock = { request };
  const err = vi.spyOn(console, 'error');
  renderHook(() => useWakeLock(true));
  await waitFor(() => expect(request).toHaveBeenCalledWith('screen'));
  await new Promise((r) => setTimeout(r, 0));
  expect(err).not.toHaveBeenCalled();
});

it('asks again when the page becomes visible', async () => {
  const sentinel = { release: vi.fn().mockResolvedValue(undefined), addEventListener: vi.fn() };
  const request = vi.fn().mockResolvedValue(sentinel);
  nav.wakeLock = { request };
  renderHook(() => useWakeLock(true));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  act(() => setVisibility('hidden'));
  act(() => setVisibility('visible'));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
});

it('releases the lock when no longer active', async () => {
  const sentinel = { release: vi.fn().mockResolvedValue(undefined), addEventListener: vi.fn() };
  nav.wakeLock = { request: vi.fn().mockResolvedValue(sentinel) };
  const { rerender } = renderHook(({ on }) => useWakeLock(on), { initialProps: { on: true } });
  await waitFor(() => expect(nav.wakeLock && (nav.wakeLock as { request: ReturnType<typeof vi.fn> }).request).toHaveBeenCalled());
  rerender({ on: false });
  await waitFor(() => expect(sentinel.release).toHaveBeenCalled());
});
