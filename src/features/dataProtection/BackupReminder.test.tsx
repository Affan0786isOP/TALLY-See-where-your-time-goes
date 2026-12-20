import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ActivityCommand, BackupActivity } from '../../domain/backupActivity';
import { BackupReminder } from './BackupReminder';

const DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * DAY_MS;
const BASE_MS = 1_700_000_000_000;
const DUE_MS = BASE_MS + THIRTY_DAYS_MS;

function makeActivity(overrides: Partial<BackupActivity> = {}): BackupActivity {
  return {
    baselineMs: BASE_MS,
    started: false,
    enabled: true,
    newSessions: 10,
    snoozeUntilMs: null,
    ...overrides,
  };
}

describe('BackupReminder', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('hides the reminder card when activity is missing, disabled, snoozed, or below thresholds', () => {
    vi.useFakeTimers();
    vi.setSystemTime(DUE_MS);
    const submit = vi.fn(async () => true);
    const onBackUp = vi.fn();

    const { rerender } = render(<BackupReminder submit={submit} onBackUp={onBackUp} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();
    expect(screen.getByText('Backup settings')).toBeInTheDocument();

    rerender(<BackupReminder activity={makeActivity({ newSessions: 9 })} submit={submit} onBackUp={onBackUp} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    vi.setSystemTime(DUE_MS - 1);
    rerender(<BackupReminder activity={makeActivity()} submit={submit} onBackUp={onBackUp} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    vi.setSystemTime(DUE_MS);
    rerender(<BackupReminder activity={makeActivity({ enabled: false })} submit={submit} onBackUp={onBackUp} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    rerender(<BackupReminder activity={makeActivity({ snoozeUntilMs: DUE_MS + 1 })} submit={submit} onBackUp={onBackUp} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();
  });

  it('shows the inline reminder when eligible and invokes onBackUp', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(DUE_MS);
    const user = userEvent.setup();
    const submit = vi.fn(async () => true);
    const onBackUp = vi.fn();

    const { rerender } = render(
      <BackupReminder activity={makeActivity({ started: false, newSessions: 12 })} submit={submit} onBackUp={onBackUp} />,
    );
    expect(screen.getByRole('region', { name: 'Time to back up this device' })).toBeInTheDocument();
    expect(screen.getByText(/12 new sessions and no backup has started on this device in at least 30 days/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back up' }));
    expect(onBackUp).toHaveBeenCalledTimes(1);

    rerender(
      <BackupReminder activity={makeActivity({ started: true, newSessions: 10 })} submit={submit} onBackUp={onBackUp} />,
    );
    expect(screen.getByText(/10 new sessions and it has been at least 30 days since your last backup started/)).toBeInTheDocument();
  });

  it('puts the saved snooze first, submits its exact duration and avoids duplicate options after a preference change', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(DUE_MS);
    const user = userEvent.setup();
    const props = { activity: makeActivity(), submit: vi.fn(async () => true), onBackUp: vi.fn() };
    const { rerender } = render(<BackupReminder {...props} preferredSnooze={3} />);
    const choices = () => screen.getAllByRole('button', { name: /^Snooze / });
    expect(choices().map(button => button.textContent)).toEqual([
      'Snooze 3 days', 'Snooze 1 day', 'Snooze 7 days', 'Snooze 30 days',
    ]);
    await user.click(screen.getByRole('button', { name: 'Snooze 3 days' }));
    expect(props.submit).toHaveBeenCalledWith({ kind: 'backup-snooze', untilMs: DUE_MS + 3 * DAY_MS });

    rerender(<BackupReminder {...props} preferredSnooze={7} />);
    expect(choices().map(button => button.textContent)).toEqual([
      'Snooze 7 days', 'Snooze 1 day', 'Snooze 30 days',
    ]);
    expect(props.submit).toHaveBeenCalledTimes(1);
  });

  it('submits snooze for 1, 7, and 30 days and respects snooze across reload', async () => {
    let now = DUE_MS;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const user = userEvent.setup();
    const submit = vi.fn<(cmd: ActivityCommand) => Promise<boolean>>(async () => true);

    const { unmount } = render(
      <BackupReminder activity={makeActivity()} submit={submit} onBackUp={vi.fn()} />,
    );

    await user.click(screen.getByRole('button', { name: 'Snooze 1 day' }));
    expect(submit).toHaveBeenNthCalledWith(1, { kind: 'backup-snooze', untilMs: DUE_MS + 1 * DAY_MS });

    await user.click(screen.getByRole('button', { name: 'Snooze 7 days' }));
    expect(submit).toHaveBeenNthCalledWith(2, { kind: 'backup-snooze', untilMs: DUE_MS + 7 * DAY_MS });

    await user.click(screen.getByRole('button', { name: 'Snooze 30 days' }));
    expect(submit).toHaveBeenNthCalledWith(3, { kind: 'backup-snooze', untilMs: DUE_MS + 30 * DAY_MS });

    // Simulate reload with persisted snooze
    unmount();
    const snoozed = makeActivity({ snoozeUntilMs: DUE_MS + 7 * DAY_MS });
    now = DUE_MS + 7 * DAY_MS - 1;
    const reloaded = render(<BackupReminder activity={snoozed} submit={submit} onBackUp={vi.fn()} />);
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    reloaded.unmount();
    now = DUE_MS + 7 * DAY_MS;
    render(<BackupReminder activity={snoozed} submit={submit} onBackUp={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Time to back up this device' })).toBeInTheDocument();
  });

  it('rechecks eligibility on visibilitychange, focus, and visible-time timer expiration', () => {
    vi.useFakeTimers();
    vi.setSystemTime(DUE_MS - 5_000);
    const submit = vi.fn(async () => true);

    // 1. Visible-time timer expiration
    const { rerender } = render(
      <BackupReminder activity={makeActivity()} submit={submit} onBackUp={vi.fn()} />,
    );
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(screen.getByRole('region', { name: 'Time to back up this device' })).toBeInTheDocument();

    // 2. visibilitychange when hidden -> visible
    const snoozeTarget = DUE_MS + 60_000;
    vi.setSystemTime(DUE_MS + 10_000);
    const visibilitySpy = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    rerender(
      <BackupReminder activity={makeActivity({ snoozeUntilMs: snoozeTarget })} submit={submit} onBackUp={vi.fn()} />,
    );
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    vi.setSystemTime(snoozeTarget);
    visibilitySpy.mockReturnValue('visible');
    act(() => {
      fireEvent(document, new Event('visibilitychange'));
    });
    expect(screen.getByRole('region', { name: 'Time to back up this device' })).toBeInTheDocument();

    // 3. window focus recheck
    const secondSnooze = snoozeTarget + 60_000;
    visibilitySpy.mockReturnValue('hidden');
    rerender(
      <BackupReminder activity={makeActivity({ snoozeUntilMs: secondSnooze })} submit={submit} onBackUp={vi.fn()} />,
    );
    expect(screen.queryByRole('region', { name: 'Time to back up this device' })).not.toBeInTheDocument();

    vi.setSystemTime(secondSnooze);
    visibilitySpy.mockReturnValue('visible');
    act(() => {
      fireEvent(window, new Event('focus'));
    });
    expect(screen.getByRole('region', { name: 'Time to back up this device' })).toBeInTheDocument();
  });

  it('toggles backup reminders in compact Backup settings details', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(DUE_MS);
    const user = userEvent.setup();
    const submit = vi.fn<(cmd: ActivityCommand) => Promise<boolean>>(async () => true);

    const { rerender } = render(
      <BackupReminder activity={makeActivity({ enabled: true })} submit={submit} onBackUp={vi.fn()} />,
    );

    await user.click(screen.getByText('Backup settings'));
    const checkbox = screen.getByRole('checkbox', { name: 'Remind me to back up' });
    expect(checkbox).toBeChecked();

    await user.click(checkbox);
    expect(submit).toHaveBeenCalledWith({ kind: 'backup-reminders', enabled: false });

    rerender(<BackupReminder activity={makeActivity({ enabled: false })} submit={submit} onBackUp={vi.fn()} />);
    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('Backup reminders are turned off on this device.')).toBeInTheDocument();

    await user.click(checkbox);
    expect(submit).toHaveBeenCalledWith({ kind: 'backup-reminders', enabled: true });
  });

  it('guards against concurrent submits and announces submit failures', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(DUE_MS);
    const user = userEvent.setup();
    let resolveSubmit!: (value: boolean) => void;
    const submit = vi.fn(
      () => new Promise<boolean>((resolve) => {
        resolveSubmit = resolve;
      }),
    );

    render(<BackupReminder activity={makeActivity()} submit={submit} onBackUp={vi.fn()} />);

    const snooze1 = screen.getByRole('button', { name: 'Snooze 1 day' });
    await user.click(snooze1);
    expect(snooze1).toHaveAttribute('aria-disabled', 'true');

    await user.click(screen.getByRole('button', { name: 'Snooze 7 days' }));
    expect(submit).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSubmit(false);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Your backup reminder setting could not be saved. Try again.');
    expect(snooze1).not.toHaveAttribute('aria-disabled');

    submit.mockRejectedValueOnce(new Error('storage error'));
    await user.click(snooze1);
    expect(screen.getByRole('alert')).toHaveTextContent('Your backup reminder setting could not be saved. Try again.');
  });
});
