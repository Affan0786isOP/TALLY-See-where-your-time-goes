import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PROGRESS_OPTIONS, type ProgressOptions } from '../../domain/engagement';
import type { Session } from '../../domain/session';
import { Progress } from './Progress';

const TODAY = '2026-12-19';
const row = (studyDate: string, minutes = 30): Session => ({
  studyDate, id: crypto.randomUUID(), subject: 'Fictional notes', minutes, confidence: 4, createdAt: 1,
});
const on = (o: Partial<ProgressOptions>): ProgressOptions => ({ ...DEFAULT_PROGRESS_OPTIONS, ...o });
const sessions = [row('2026-12-17', 60), row('2026-12-18', 90), row(TODAY, 30)];

describe('Progress', () => {
  it('shows nothing optional by default and never shares automatically', () => {
    render(<Progress sessions={sessions} today={TODAY} save={vi.fn()} />);
    for (const name of ['Study streak', 'Milestones', 'Personal bests']) expect(screen.queryByLabelText(name)).toBeNull();
    expect(screen.queryByText('Private study recap')).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Show my study streak' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Celebrate new milestones/ })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Save choices' })).toBeDisabled();
  });

  it('shows enabled sections, including the reused private recap, and hides them again on opt-out', () => {
    const { rerender } = render(<Progress sessions={sessions} today={TODAY}
      options={on({ streaks: true, personalBests: true, recap: true })} save={vi.fn()} />);
    expect(screen.getByLabelText('Study streak')).toHaveTextContent('3 days current');
    expect(screen.getByLabelText('Personal bests')).toHaveTextContent('Best day: 1 h 30 min');
    expect(screen.getByRole('button', { name: 'Show private recap' })).toBeInTheDocument();
    rerender(<Progress sessions={sessions} today={TODAY} options={DEFAULT_PROGRESS_OPTIONS} save={vi.fn()} />);
    expect(screen.queryByLabelText('Study streak')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show private recap' })).toBeNull();
  });

  it('saves edited choices including planned rest days, and reports a failed save without changing the draft away', async () => {
    const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(<Progress sessions={sessions} today={TODAY} save={save} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show milestones' }));
    fireEvent.change(screen.getByLabelText('Rest date'), { target: { value: '2026-12-20' } });
    await userEvent.click(screen.getByRole('button', { name: 'Add rest day' }));
    expect(screen.getByText('20 December 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save choices' }));
    expect(save).toHaveBeenLastCalledWith({ ...DEFAULT_PROGRESS_OPTIONS, milestones: true, restDates: ['2026-12-20'] });
    expect(await screen.findByText('Could not save. Your choices are not changed.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Show milestones' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Save choices' }));
    expect(await screen.findByText('Choices saved.')).toBeInTheDocument();
  });

  it('rejects duplicate rest dates and lets a rest day be removed', async () => {
    render(<Progress sessions={sessions} today={TODAY} options={on({ restDates: ['2026-12-20'] })} save={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Rest date'), { target: { value: '2026-12-20' } });
    expect(screen.getByRole('button', { name: 'Add rest day' })).toBeDisabled();
    expect(screen.getByText('That date is already planned.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove rest day 20 December 2026' }));
    expect(screen.queryByText('20 December 2026')).toBeNull();
  });

  it('previews only aggregate shared data, on request, with no subjects or dates', async () => {
    render(<Progress sessions={sessions} today={TODAY} options={on({ streaks: true })} save={vi.fn()} />);
    expect(screen.queryByText(/study days logged/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Preview summary' }));
    expect(screen.getByText('3 study days logged, 3 h in total')).toBeInTheDocument();
    expect(screen.getByText('Longest run: 3 days')).toBeInTheDocument();
    expect(screen.getByText(/No subjects, topics, dates or rest days/)).toBeInTheDocument();
    expect(screen.queryByText(/Fictional/)).toBeNull();
  });

  it('celebrates only when opted in and a milestone was crossed today, as static text', () => {
    const nine = Array.from({ length: 9 }, (_, i) => row(`2026-12-${String(i + 1).padStart(2, '0')}`));
    const crossed = [...nine, row(TODAY)];
    const { rerender } = render(<Progress sessions={crossed} today={TODAY} options={on({ milestones: true })} save={vi.fn()} />);
    expect(screen.queryByText(/Milestone reached today/)).toBeNull();
    rerender(<Progress sessions={crossed} today={TODAY} options={on({ milestones: true, celebrations: true })} save={vi.fn()} />);
    expect(screen.getByText('Milestone reached today: 10 study days logged.')).toBeInTheDocument();
    rerender(<Progress sessions={nine} today={TODAY} options={on({ milestones: true, celebrations: true })} save={vi.fn()} />);
    expect(screen.queryByText(/Milestone reached today/)).toBeNull();
  });

  it('is unavailable for an unverifiable local date', () => {
    render(<Progress sessions={sessions} today="bad" options={on({ streaks: true })} save={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Progress is unavailable');
    expect(screen.queryByLabelText('Study streak')).toBeNull();
  });
});
