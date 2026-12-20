import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { readFocusTimer, startFocusTimer } from '../../domain/focusTimer';
import { FocusSurface } from './FocusSurface';

const restore: Array<() => void> = [];
function override(target: object, key: string, descriptor: PropertyDescriptor) {
  const previous = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, { configurable: true, ...descriptor });
  restore.push(() => {
    if (previous) Object.defineProperty(target, key, previous);
    else Reflect.deleteProperty(target, key);
  });
}
afterEach(() => {
  for (const reset of restore.splice(0)) reset();
});

function runningTimer() {
  const now = Date.UTC(2026, 11, 19, 10);
  const run = startFocusTimer('first', { mode: 'countdown', minutes: 25 }, now);
  return {
    run, projection: readFocusTimer(run, { kind: 'recovery', epochMs: now, dateAt: () => '2026-12-19' }),
    generation: 1, busy: false, pending: null, pendingMode: undefined, message: undefined,
    manualCompletion: false, confirmCompletion: vi.fn(), start: vi.fn(), act: vi.fn(), discard: vi.fn(),
  };
}

it('restores the fullscreen toggle after native exit from Dashboard even during a timer update', () => {
  const fullscreen: { active: Element | null } = { active: null };
  override(document, 'fullscreenEnabled', { value: true });
  override(document, 'fullscreenElement', { get: () => fullscreen.active });
  override(Element.prototype, 'requestFullscreen', { value: async function (this: Element) {
    fullscreen.active = this;
    document.dispatchEvent(new Event('fullscreenchange'));
  } });
  const controller = runningTimer();
  const props = { expandOnMount: true, retry: <button>Retry</button> };
  const { rerender } = render(<FocusSurface {...props} controller={controller} />);
  expect(fullscreen.active).not.toBeNull();
  screen.getByRole('button', { name: 'Exit fullscreen' }).focus();
  rerender(<FocusSurface {...props} controller={{ ...controller, busy: true }} />);
  fullscreen.active = null;
  fireEvent(document, new Event('fullscreenchange'));
  expect(screen.getByRole('button', { name: 'Fullscreen' })).toBeDisabled();
  rerender(<FocusSurface {...props} controller={{ ...controller, generation: 2 }} />);
  expect(screen.getByRole('button', { name: 'Fullscreen' })).toHaveFocus();
  expect(controller.act).not.toHaveBeenCalled();
});

it('returns keyboard focus from denied expanded view without invoking the focused timer action', async () => {
  override(document, 'fullscreenEnabled', { value: true });
  override(Element.prototype, 'requestFullscreen', { value: vi.fn().mockRejectedValue(new Error('Denied')) });
  const user = userEvent.setup();
  const controller = runningTimer();
  render(<FocusSurface controller={controller} expandOnMount />);
  await screen.findByText(/Browser fullscreen was blocked/);
  screen.getByRole('button', { name: 'Pause' }).focus();
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Fullscreen' })).toHaveFocus();
  expect(screen.queryByText(/Browser fullscreen was blocked/)).toBeNull();
  expect(controller.act).not.toHaveBeenCalled();
});
