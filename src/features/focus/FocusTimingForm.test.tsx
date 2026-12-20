import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PomodoroTiming } from '../../domain/focusTimer';
import { FocusTimingForm } from './FocusTimingForm';

const baseTiming: PomodoroTiming = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  rounds: 4,
};

describe('FocusTimingForm', () => {
  it('renders controlled fields from timing and applies only on explicit submit', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<FocusTimingForm timing={baseTiming} onApply={onApply} busy={false} />);
    expect(screen.queryByRole('group', { name: 'Apply from' })).not.toBeInTheDocument();

    const focusInput = screen.getByLabelText('Focus (minutes)');
    const shortInput = screen.getByLabelText('Short break (minutes)');
    const longInput = screen.getByLabelText('Long break (minutes)');
    const roundsInput = screen.getByLabelText('Rounds');

    expect(focusInput).toHaveValue('25');
    expect(shortInput).toHaveValue('5');
    expect(longInput).toHaveValue('15');
    expect(roundsInput).toHaveValue('4');

    await user.clear(focusInput);
    await user.type(focusInput, '45');
    await user.clear(shortInput);
    await user.type(shortInput, '10');
    await user.clear(longInput);
    await user.type(longInput, '20');
    await user.clear(roundsInput);
    await user.type(roundsInput, '3');

    expect(onApply).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledExactlyOnceWith({
      focusMinutes: 45,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      rounds: 3,
    });
  });

  it('defaults live edits to the next cycle and submits an explicit next-round override once', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onApplyNextRound = vi.fn();
    render(<FocusTimingForm timing={baseTiming} onApply={onApply} busy={false} nextRound={3} onApplyNextRound={onApplyNextRound} />);
    expect(screen.getByRole('group', { name: 'Apply from' })).toBeInTheDocument();
    const cycle = screen.getByRole('radio', { name: 'Next cycle' });
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(cycle).toBeChecked();
    await user.click(apply);
    expect(onApply).toHaveBeenCalledExactlyOnceWith(baseTiming);
    const focus = screen.getByLabelText('Focus (minutes)');
    await user.clear(focus);
    await user.type(focus, '45');
    await user.click(screen.getByRole('radio', { name: 'Next round' }));
    expect(onApplyNextRound).not.toHaveBeenCalled();
    await user.click(apply);
    expect(onApplyNextRound).toHaveBeenCalledExactlyOnceWith({ ...baseTiming, focusMinutes: 45 });
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(cycle).toBeChecked();
  });

  it('explains unavailable overrides and still allows shorter future cycles', async () => {
    const user = userEvent.setup();
    const props = { timing: baseTiming, onApply: vi.fn(), busy: false, onApplyNextRound: vi.fn() };
    const { rerender } = render(<FocusTimingForm {...props} nextRound={3} />);
    const round = screen.getByRole('radio', { name: 'Next round' });
    await user.click(round);
    const count = screen.getByLabelText('Rounds');
    await user.clear(count);
    await user.type(count, '2');
    expect(round).toBeDisabled();
    expect(round).toHaveAccessibleDescription(/at least 3 rounds/);
    expect(screen.getByRole('radio', { name: 'Next cycle' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(props.onApply).toHaveBeenCalledExactlyOnceWith({ ...baseTiming, rounds: 2 });
    expect(props.onApplyNextRound).not.toHaveBeenCalled();
    rerender(<FocusTimingForm {...props} nextRound={null} />);
    expect(round).toBeDisabled();
    expect(round).toHaveAccessibleDescription('No focus round remains in this cycle.');
  });

  it('validates domain limits and minRounds, shows accessible errors, and focuses first invalid field', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(<FocusTimingForm timing={baseTiming} onApply={onApply} busy={false} minRounds={3} />);

    const focusInput = screen.getByLabelText('Focus (minutes)');
    const shortInput = screen.getByLabelText('Short break (minutes)');
    const longInput = screen.getByLabelText('Long break (minutes)');
    const roundsInput = screen.getByLabelText('Rounds');

    await user.clear(focusInput);
    await user.type(focusInput, '121');
    await user.clear(shortInput);
    await user.type(shortInput, '1.5');
    await user.clear(longInput);
    await user.type(longInput, '0');
    await user.clear(roundsInput);
    await user.type(roundsInput, '2');

    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(onApply).not.toHaveBeenCalled();
    expect(focusInput).toHaveFocus();
    expect(focusInput).toHaveAttribute('aria-invalid', 'true');
    expect(focusInput).toHaveAccessibleDescription('Enter a whole number from 1 to 120.');
    expect(shortInput).toHaveAttribute('aria-invalid', 'true');
    expect(shortInput).toHaveAccessibleDescription('Enter a whole number from 1 to 60.');
    expect(longInput).toHaveAttribute('aria-invalid', 'true');
    expect(longInput).toHaveAccessibleDescription('Enter a whole number from 1 to 60.');
    expect(roundsInput).toHaveAttribute('aria-invalid', 'true');
    expect(roundsInput).toHaveAccessibleDescription('Enter a whole number from 3 to 12.');

    await user.clear(focusInput);
    await user.type(focusInput, '30');
    await user.clear(shortInput);
    await user.type(shortInput, '5');
    await user.clear(longInput);
    await user.type(longInput, '15');
    await user.clear(roundsInput);
    await user.type(roundsInput, '3');

    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledExactlyOnceWith({
      focusMinutes: 30,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      rounds: 3,
    });
  });

  it('disables controls when busy and syncs when timing prop changes', () => {
    const onApply = vi.fn();
    const { rerender } = render(<FocusTimingForm timing={baseTiming} onApply={onApply} busy />);

    expect(screen.getByLabelText('Focus (minutes)')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();

    rerender(
      <FocusTimingForm
        timing={{ focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20, rounds: 3 }}
        onApply={onApply}
        busy={false}
      />,
    );

    expect(screen.getByLabelText('Focus (minutes)')).toHaveValue('50');
    expect(screen.getByLabelText('Short break (minutes)')).toHaveValue('10');
    expect(screen.getByLabelText('Long break (minutes)')).toHaveValue('20');
    expect(screen.getByLabelText('Rounds')).toHaveValue('3');
  });
});
