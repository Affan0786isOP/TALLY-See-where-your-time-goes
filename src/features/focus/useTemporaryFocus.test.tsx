import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FocusWorkspace } from './FocusWorkspace';
import { useTemporaryFocus, type TemporaryFocusAvailability } from './useTemporaryFocus';

function setup() {
  let elapsed = 0;
  let wallAdjustment = 0;
  const runtime = { now: () => ({
    epochMs: 1_797_660_000_000 + elapsed + wallAdjustment, monotonicMs: elapsed,
  }) };
  const mounted = renderHook(({ availability }) => useTemporaryFocus(availability, runtime), {
    initialProps: { availability: 'confirmed-empty-unwritable' as TemporaryFocusAvailability },
  });
  return {
    ...mounted,
    elapsed: (ms: number) => { elapsed += ms; },
    advance: (ms: number) => {
      elapsed += ms;
      act(() => { vi.advanceTimersByTime(1000); });
    },
    changeWall: (ms: number) => { wallAdjustment += ms; },
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('requires consent, starts exactly one timer, and never writes browser study data', () => {
  const store = vi.spyOn(Storage.prototype, 'setItem');
  const remove = vi.spyOn(Storage.prototype, 'removeItem');
  const { result, advance, unmount } = setup();
  act(() => { expect(result.current.act({ type: 'start' })).toBe(false); });
  expect(result.current.isConsented).toBe(false);
  expect(result.current.view.state.kind).toBe('idle');
  expect(vi.getTimerCount()).toBe(0);
  act(() => { result.current.consent(); });
  expect(result.current.view.temporary).toBe(true);
  act(() => { result.current.act({ type: 'duration', value: '1' }); });
  act(() => {
    result.current.act({ type: 'start' });
    result.current.act({ type: 'start' });
  });
  expect(vi.getTimerCount()).toBe(1);
  expect(result.current.view.clock.seconds).toBe(60);
  advance(60_000);
  expect(result.current.pendingReviews.map(review => review.runId)).toEqual(['temporary-focus-1']);
  expect(result.current.view.announcement).toBe('Timer finished. No study record was saved.');
  expect(result.current.view.state.kind).toBe('finished');
  expect(vi.getTimerCount()).toBe(0);
  expect(store).not.toHaveBeenCalled();
  expect(remove).not.toHaveBeenCalled();
  unmount();
});

it('rejects invalid duration, does not skip the Pomodoro transition choice, and queues review only', () => {
  const { result, advance } = setup();
  act(() => { result.current.consent(); });
  act(() => { result.current.act({ type: 'duration', value: '241' }); });
  act(() => { result.current.act({ type: 'start' }); });
  expect(result.current.view.countdownSetup?.error).toMatch(/1 to 240/);
  expect(result.current.view.state.kind).toBe('idle');
  act(() => { result.current.act({ type: 'mode', mode: 'pomodoro' }); });
  act(() => { result.current.act({ type: 'start' }); });
  expect(result.current.view.state.kind).toBe('idle');
  act(() => { result.current.act({ type: 'transition', transition: 'manual' }); });
  expect(result.current.view.state.kind).toBe('idle');
  act(() => { result.current.act({ type: 'start' }); });
  advance(25 * 60_000);
  expect(result.current.view.state).toEqual({ kind: 'waiting', completedPhase: 'focus', nextPhase: 'short-break' });
  expect(vi.getTimerCount()).toBe(0);
  expect(result.current.pendingReviews).toHaveLength(0);
  act(() => { result.current.act({ type: 'start-break' }); });
  expect(result.current.view.state).toEqual({ kind: 'running', phase: 'short-break' });
  act(() => { result.current.act({ type: 'finish' }); });
  expect(result.current.pendingReviews[0]?.rounds[0]?.activeMs).toBe(25 * 60_000);
  expect(result.current.act({ type: 'review' })).toBe(false); // host supplies the sheet; the hook never saves
});

it('uses one visible interval, freezes a paused stopwatch, and ignores stale controls', () => {
  const { result, advance, unmount } = setup();
  act(() => { result.current.consent(); });
  act(() => { result.current.act({ type: 'mode', mode: 'stopwatch' }); });
  act(() => { result.current.act({ type: 'start' }); });
  const firstRunControl = result.current.act;
  advance(5100);
  expect(result.current.view.clock.seconds).toBe(5);
  act(() => { result.current.act({ type: 'pause' }); });
  expect(vi.getTimerCount()).toBe(0);
  advance(90_000);
  expect(result.current.view.clock.seconds).toBe(5);
  act(() => { result.current.act({ type: 'resume' }); });
  act(() => { firstRunControl({ type: 'finish' }); });
  expect(result.current.view.state.kind).toBe('running');
  advance(2400);
  expect(result.current.view.clock.seconds).toBe(7);
  act(() => { result.current.act({ type: 'finish' }); });
  expect(result.current.completedReview?.rounds[0]?.activeMs).toBe(7500);
  act(() => { result.current.nextRun(); });
  act(() => { result.current.act({ type: 'start' }); });
  expect(result.current.pendingReviews).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('stops ticks while hidden and catches up once without silently saving or duplicating', () => {
  let hidden = false;
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => hidden ? 'hidden' : 'visible');
  const { result, elapsed } = setup();
  act(() => { result.current.consent(); });
  act(() => { result.current.act({ type: 'duration', value: '1' }); });
  act(() => { result.current.act({ type: 'start' }); });
  elapsed(15_000);
  hidden = true;
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(vi.getTimerCount()).toBe(0);
  elapsed(47_000);
  hidden = false;
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  act(() => { window.dispatchEvent(new Event('pageshow')); });
  expect(result.current.pendingReviews).toHaveLength(1);
  expect(result.current.pendingReviews[0]?.rounds[0]?.provenance).toBe('completed-while-away');
  expect(result.current.pendingReviews[0]?.rounds[0]?.activeMs).toBe(60_000);
  expect(result.current.view.recoveryNotice).toBe('Check elapsed time in review.');
  act(() => { result.current.discardReview('temporary-focus-1'); });
  expect(result.current.pendingReviews).toHaveLength(0);
});

it('does not complete from a visible wall-clock jump, and keeps its review warning', () => {
  const { result, changeWall, advance } = setup();
  act(() => { result.current.consent(); });
  act(() => { result.current.act({ type: 'duration', value: '1' }); });
  act(() => { result.current.act({ type: 'start' }); });
  changeWall(7200_000);
  advance(1000);
  expect(result.current.view.clock.seconds).toBe(59);
  expect(result.current.view.state.kind).toBe('running');
  expect(result.current.view.recoveryNotice).toBe('Check elapsed time in review.');
  changeWall(-7200_000);
  advance(59_000);
  expect(result.current.completedReview?.checkElapsed).toBe(true);
});

it('does not restore temporary data in a newly mounted controller', () => {
  const { result, advance, unmount } = setup();
  act(() => { result.current.consent(); });
  act(() => { result.current.act({ type: 'duration', value: '1' }); });
  act(() => { result.current.act({ type: 'start' }); });
  advance(60_000);
  expect(result.current.pendingReviews).toHaveLength(1);
  unmount();
  const another = setup();
  expect(another.result.current.pendingReviews).toHaveLength(0);
  expect(another.result.current.isConsented).toBe(false);
});

it('does not treat an unreadable store or a known active run as eligible', () => {
  const { result, rerender } = setup();
  for (const availability of ['unknown', 'other-run', 'writable'] as const) {
    rerender({ availability });
    act(() => { expect(result.current.consent()).toBe(false); });
    expect(result.current.canConsent).toBe(false);
    expect(result.current.isConsented).toBe(false);
  }
  rerender({ availability: 'confirmed-empty-unwritable' });
  act(() => { expect(result.current.consent()).toBe(true); });
  rerender({ availability: 'other-run' });
  act(() => { expect(result.current.act({ type: 'start' })).toBe(false); });
  expect(result.current.view.state.kind).toBe('idle');
});

it('drives the controlled Focus controls only after the separate consent action', () => {
  let elapsed = 0;
  const runtime = { now: () => ({ epochMs: 1_797_660_000_000 + elapsed, monotonicMs: elapsed }) };
  function Scene() {
    const focus = useTemporaryFocus('confirmed-empty-unwritable', runtime);
    return focus.isConsented
      ? <FocusWorkspace {...focus.view} onAction={focus.act} />
      : <button onClick={focus.consent}>Continue without saving</button>;
  }
  render(<Scene />);
  expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continue without saving' }));
  expect(screen.getByText(/Temporary session/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(screen.getByRole('timer', { name: 'Remaining time' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled();
  elapsed = 60_000;
  act(() => { vi.advanceTimersByTime(1000); });
  fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
  expect(screen.getByRole('status')).toHaveTextContent('No study record was saved.');
  expect(screen.getByRole('button', { name: 'Pending reviews (1)' })).toBeVisible();
});
