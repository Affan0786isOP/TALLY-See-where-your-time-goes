import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { FocusWorkspace, type FocusWorkspaceProps } from './FocusWorkspace';

function focusProps(overrides: Partial<FocusWorkspaceProps> = {}): FocusWorkspaceProps {
  return {
    mode: 'countdown',
    state: { kind: 'idle' },
    clock: { seconds: 1500, totalSeconds: 1500 },
    pendingCount: 0,
    onAction: vi.fn(),
    ...overrides,
  };
}

it('offers one-action default start without a preset or a subject', async () => {
  const user = userEvent.setup();
  const props = focusProps();
  render(<FocusWorkspace {...props} />);
  const clock = screen.getByRole('timer', { name: 'Remaining time' });
  expect(clock).toHaveTextContent('25:00');
  expect(clock).toHaveTextContent('25 minutes of 25 minutes; 0% elapsed');
  expect(clock).toHaveAttribute('aria-live', 'off');
  expect(clock.querySelectorAll('line')).toHaveLength(60);
  expect(screen.getByRole('radio', { name: 'Countdown' })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Start' }));
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith({ type: 'start' });
});

it('supports native keyboard mode selection without starting another timer', async () => {
  const user = userEvent.setup();
  const props = focusProps();
  render(<FocusWorkspace {...props} />);
  screen.getByRole('radio', { name: 'Countdown' }).focus();
  await user.keyboard('{ArrowRight}');
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith({ type: 'mode', mode: 'pomodoro' });
});

it('keeps the running/paused control mounted, locks mode changes, and finishes explicitly', async () => {
  const user = userEvent.setup();
  const props = focusProps({ state: { kind: 'running', phase: 'focus' } });
  const { rerender } = render(<FocusWorkspace {...props} />);
  const pause = screen.getByRole('button', { name: 'Pause' });
  expect(screen.getByRole('radio', { name: 'Stopwatch' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Presets' })).not.toBeInTheDocument();
  await user.click(pause);
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'pause' });
  rerender(<FocusWorkspace {...props} state={{ kind: 'paused', phase: 'focus' }} />);
  const resume = screen.getByRole('button', { name: 'Resume' });
  expect(resume).toBe(pause);
  expect(resume).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'resume' });
  await user.click(screen.getByRole('button', { name: 'Finish' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'finish' });
});

it('announces Pomodoro phase and round changes once, without narrating ticks or pauses', () => {
  const pomodoro = { round: 1, rounds: 4, transition: 'manual' } as const;
  const props = focusProps({ mode: 'pomodoro', pomodoro, state: { kind: 'running', phase: 'focus' } });
  const { rerender } = render(<FocusWorkspace {...props} />);
  const status = screen.getByRole('status');
  expect(status).toHaveAttribute('aria-live', 'polite');
  expect(status).toBeEmptyDOMElement();
  rerender(<FocusWorkspace {...props} clock={{ seconds: 1499, totalSeconds: 1500 }} />);
  expect(status).toBeEmptyDOMElement();

  rerender(<FocusWorkspace {...props} state={{ kind: 'waiting', completedPhase: 'focus', nextPhase: 'short-break' }} />);
  expect(status).toHaveTextContent('Short break ready. Round 1 of 4.');
  rerender(<FocusWorkspace {...props} state={{ kind: 'running', phase: 'short-break' }} />);
  expect(status).toHaveTextContent('Short break. Round 1 of 4.');
  const observer = new MutationObserver(() => {});
  observer.observe(status, { childList: true, characterData: true, subtree: true });
  rerender(<FocusWorkspace {...props} state={{ kind: 'running', phase: 'short-break' }} clock={{ seconds: 299 }} />);
  rerender(<FocusWorkspace {...props} state={{ kind: 'paused', phase: 'short-break' }} />);
  expect(observer.takeRecords()).toHaveLength(0);
  observer.disconnect();

  rerender(<FocusWorkspace {...props} pomodoro={{ ...pomodoro, round: 2 }} />);
  expect(status).toHaveTextContent('Focus. Round 2 of 4.');
  rerender(<FocusWorkspace {...props} pomodoro={{ ...pomodoro, round: 3 }} />);
  expect(status).toHaveTextContent('Focus. Round 3 of 4.');
  rerender(<FocusWorkspace {...props} state={{ kind: 'finished' }} announcement="Timer finished." />);
  expect(status).toHaveTextContent(/^Timer finished\.$/);
});

it('starts a waiting break explicitly, allows skipping it, then shows Review at completion', async () => {
  const user = userEvent.setup();
  const props = focusProps({ mode: 'pomodoro', state: { kind: 'waiting', completedPhase: 'focus', nextPhase: 'short-break' },
    pomodoro: { round: 2, rounds: 4, transition: 'manual' } });
  const { rerender } = render(<FocusWorkspace {...props} />);
  expect(screen.getByText('Round 2 of 4')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Start break' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'start-break' });
  await user.click(screen.getByRole('button', { name: 'Skip break' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'skip-break' });
  rerender(<FocusWorkspace {...props} state={{ kind: 'finished' }} clock={{ ...props.clock, seconds: 0 }} pendingCount={2} />);
  expect(screen.getByRole('radio', { name: 'Stopwatch' })).toBeEnabled();
  expect(screen.getByRole('timer')).toHaveTextContent('0 seconds of 25 minutes; 100% elapsed');
  await user.click(screen.getByRole('button', { name: 'Review' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'review' });
  await user.click(screen.getByRole('button', { name: 'Pending reviews (2)' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'pending-reviews' });
});

it('has no preselected Pomodoro transition on first use and selecting one does not start', async () => {
  const user = userEvent.setup();
  const props = focusProps({ mode: 'pomodoro', pomodoro: { round: 1, rounds: 4, transition: null } });
  const { rerender } = render(<FocusWorkspace {...props} />);
  const choices = within(screen.getByRole('group', { name: 'How should your Pomodoro rounds work?' }));
  expect(choices.getAllByRole('radio')).toHaveLength(3);
  for (const option of choices.getAllByRole('radio')) expect(option).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  await user.click(choices.getByRole('radio', { name: /Fully automatic/ }));
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith({ type: 'transition', transition: 'fully-automatic' });
  rerender(<FocusWorkspace {...props} pomodoro={{ round: 1, rounds: 4, transition: 'fully-automatic' }} />);
  expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Fully automatic' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'transitions' });
});

it('blocks fractional durations, associates the error, and clamps range steps', async () => {
  const user = userEvent.setup();
  const props = focusProps({ countdownSetup: { minutes: '1.5' } });
  const { rerender } = render(<FocusWorkspace {...props} />);
  const input = screen.getByRole('textbox', { name: 'Duration (minutes)' });
  expect(input).toHaveAccessibleDescription('Enter a whole number from 1 to 240.');
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  rerender(<FocusWorkspace {...props} countdownSetup={{ minutes: '238' }} />);
  await user.click(screen.getByRole('button', { name: 'Increase duration by 5 minutes' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'duration', value: '240' });
  rerender(<FocusWorkspace {...props} countdownSetup={{ minutes: '240' }} />);
  expect(screen.getByRole('button', { name: 'Increase duration by 5 minutes' })).toBeDisabled();
  rerender(<FocusWorkspace {...props} countdownSetup={{ minutes: '3' }} />);
  await user.click(screen.getByRole('button', { name: 'Decrease duration by 5 minutes' }));
  expect(props.onAction).toHaveBeenLastCalledWith({ type: 'duration', value: '1' });
});

it('renders open-ended digital Stopwatch without a dial or target and does not announce ticks', () => {
  const props = focusProps({ mode: 'stopwatch', state: { kind: 'running', phase: 'focus' },
    clock: { seconds: 360002 }, announcement: 'Timer resumed' });
  const { rerender } = render(<FocusWorkspace {...props} />);
  const clock = screen.getByRole('timer', { name: 'Elapsed time' });
  expect(clock).toHaveTextContent('100:00:02');
  expect(clock).toHaveTextContent('100 hours, 2 seconds');
  expect(clock.querySelector('svg')).toBeNull();
  expect(clock).not.toHaveTextContent('of ');
  expect(screen.getByRole('status')).toHaveTextContent('Timer resumed');
  rerender(<FocusWorkspace {...props} clock={{ seconds: 360003 }} />);
  expect(screen.getByRole('status')).toHaveTextContent('Timer resumed');
  expect(clock).toHaveTextContent('100:00:03');
});

it('keeps the same temporary warning and clock in fullscreen without permissions or implicit actions', async () => {
  const user = userEvent.setup();
  const props = focusProps({ state: { kind: 'paused', phase: 'focus' }, clock: { seconds: 727, totalSeconds: 1500 },
    fullscreen: true, temporary: true, recoveryNotice: 'Timer paused · Resume' });
  render(<FocusWorkspace {...props} />);
  expect(screen.getByRole('timer')).toHaveTextContent('12:07');
  expect(screen.getByText(/Closing or refreshing this tab/)).toBeInTheDocument();
  expect(screen.getByText('Timer paused · Resume')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Quick settings' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Exit fullscreen' }));
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith({ type: 'exit-fullscreen' });
});
