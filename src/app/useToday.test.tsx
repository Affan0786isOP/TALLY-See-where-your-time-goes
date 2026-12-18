import { act, cleanup, renderHook } from '@testing-library/react';
import { useToday } from './state';

const now = () => new Date();
const resumeEvents = [
  { type: 'visibilitychange', target: document },
  { type: 'focus', target: window },
  { type: 'pageshow', target: window },
];

describe('useToday', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 12));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('advances the date at local midnight while the tab stays open', () => {
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59, 59));
    const { result } = renderHook(() => useToday(now));

    act(() => { vi.advanceTimersByTime(999); });
    expect(result.current.today).toBe('2026-12-16');

    act(() => { vi.advanceTimersByTime(101); });
    expect(result.current.today).toBe('2026-12-17');
  });

  it.each(resumeEvents)('refreshes and reschedules on $type after a suspended clock jump (DT-05)', ({ type, target }) => {
    const { result } = renderHook(() => useToday(now));
    expect(result.current.today).toBe('2026-12-16');

    vi.setSystemTime(new Date(2026, 11, 17, 23, 59, 59));
    act(() => {
      target.dispatchEvent(new Event(type));
      target.dispatchEvent(new Event(type));
    });

    expect(result.current.today).toBe('2026-12-17');
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(1100); });
    expect(result.current.today).toBe('2026-12-18');
    expect(vi.getTimerCount()).toBe(1);
  });

  it('checks the actual local date on demand before submission', () => {
    const { result } = renderHook(() => useToday(now));
    vi.setSystemTime(new Date(2026, 11, 20, 9));
    expect(result.current.today).toBe('2026-12-16');

    act(() => { expect(result.current.refreshToday()).toBe('2026-12-20'); });
    expect(result.current.today).toBe('2026-12-20');
  });

  it('cleans up the timer and resume listeners on unmount', () => {
    const readClock = vi.fn(now);
    const { unmount } = renderHook(() => useToday(readClock));
    unmount();
    readClock.mockClear();

    for (const { type, target } of resumeEvents) {
      target.dispatchEvent(new Event(type));
    }

    expect(readClock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
