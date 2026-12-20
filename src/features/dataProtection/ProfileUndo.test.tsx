import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfileUndo } from './ProfileUndo';

const NOW = 1_700_000_000_000;
const undo = { id: 'undo-1', createdAt: NOW - 60_000, expiresAt: NOW + 3_600_000 };

function setup(submit = vi.fn().mockResolvedValue(true)) {
  const user = userEvent.setup();
  render(<ProfileUndo undo={undo} submit={submit} />);
  return { user, submit };
}

describe('ProfileUndo', () => {
  const reload = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(NOW);
    vi.stubGlobal('location', { ...window.location, reload });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    reload.mockClear();
  });

  it('explains the deadline, next edit, and retained pending reviews', () => {
    setup();
    expect(screen.getByText(/You can undo until/)).toBeInTheDocument();
    expect(screen.getByText(/Your next edit to saved data also ends this option/)).toBeInTheDocument();
    expect(screen.getByText(/Pending Focus reviews on this device are retained/)).toBeInTheDocument();
  });

  it('needs a separate confirm step and reloads after a successful undo', async () => {
    const { user, submit } = setup();
    await user.click(screen.getByRole('button', { name: 'Undo last restore' }));
    expect(submit).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Confirm Undo' }));
    expect(submit).toHaveBeenCalledExactlyOnceWith('undo-restore', 'undo-1');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('cancels a confirm step without submitting and returns focus', async () => {
    const { user, submit } = setup();
    await user.click(screen.getByRole('button', { name: 'Discard undo copy' }));
    await user.keyboard('{Escape}');
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Discard undo copy' })).toHaveFocus();
  });

  it('discards only after its own confirm and reports the restore as permanent', async () => {
    const { user, submit } = setup();
    await user.click(screen.getByRole('button', { name: 'Discard undo copy' }));
    expect(screen.queryByRole('button', { name: 'Confirm Undo' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm Discard' }));
    expect(submit).toHaveBeenCalledExactlyOnceWith('discard-undo', 'undo-1');
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByText(/This restore is now permanent/)).toBeInTheDocument();
  });

  it.each([
    ['resolves false', () => vi.fn().mockResolvedValue(false)],
    ['rejects', () => vi.fn().mockRejectedValue(new Error('x'))],
  ])('says the result is unconfirmed and asks to reload when undo %s', async (_name, make) => {
    const { user } = setup(make());
    await user.click(screen.getByRole('button', { name: 'Undo last restore' }));
    await user.click(screen.getByRole('button', { name: 'Confirm Undo' }));
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be confirmed.*Reload Tally.*before trying again/);
    expect(screen.getByRole('button', { name: 'Undo last restore' })).toBeEnabled();
  });

  it('disables Undo at expiry and requests discard exactly once', async () => {
    const { submit } = setup();
    await act(async () => { vi.setSystemTime(undo.expiresAt); await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.queryByRole('button', { name: 'Undo last restore' })).not.toBeInTheDocument();
    expect(submit).toHaveBeenCalledExactlyOnceWith('discard-undo', 'undo-1');
    expect(screen.getByText(/deadline has passed/)).toBeInTheDocument();
    expect(screen.getByText(/This restore is now permanent/)).toBeInTheDocument();
  });

  it('treats a clock rollback as closed and does not guess when discard fails', async () => {
    const { submit } = setup(vi.fn().mockResolvedValue(false));
    await act(async () => { vi.setSystemTime(NOW - 3_600_000); await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.queryByRole('button', { name: 'Undo last restore' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/could not confirm the undo copy was discarded/);
    // Restoring the clock must not reopen Undo or retry the discard.
    await act(async () => { vi.setSystemTime(NOW); await vi.advanceTimersByTimeAsync(5000); });
    expect(screen.queryByRole('button', { name: 'Undo last restore' })).not.toBeInTheDocument();
    expect(submit).toHaveBeenCalledOnce();
  });

  it('starts closed and discards once when already expired on mount', async () => {
    const submit = vi.fn().mockResolvedValue(true);
    render(<ProfileUndo undo={{ ...undo, expiresAt: NOW - 1 }} submit={submit} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(screen.queryByRole('button', { name: 'Undo last restore' })).not.toBeInTheDocument();
    expect(submit).toHaveBeenCalledExactlyOnceWith('discard-undo', 'undo-1');
  });
});
