import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PeriodComparisonSource } from '../../domain/periodComparison';
import type { Session } from '../../domain/session';
import { StudyReturnRecap } from './StudyReturnRecap';

const TODAY = '2026-12-19';
const before = '2026-12-12';
const after = '2026-12-16';
const row = (studyDate: string): Session => ({
  studyDate, id: crypto.randomUUID(), subject: 'Fictional notes', minutes: 30, confidence: 4, createdAt: 1,
});
const confirmed = (...dates: string[]): PeriodComparisonSource => ({
  kind: 'confirmed-sessions', sessions: dates.map(row),
});
const showButton = () => screen.getByRole('button', { name: 'Show private recap' });
const openRecap = () => userEvent.click(showButton());

describe('private study recap candidate', () => {
  it('does not inspect the snapshot or mount dates before explicit request, and closes without retaining them', async () => {
    const getSessions = vi.fn(() => [row(before), row(after)]);
    render(<StudyReturnRecap source={{ kind: 'confirmed-sessions', get sessions() { return getSessions(); } }} today={TODAY} />);
    expect(showButton()).toHaveAttribute('aria-expanded', 'false');
    expect(getSessions).not.toHaveBeenCalled();
    expect(screen.queryByText('16 December 2026')).toBeNull();

    showButton().focus();
    await userEvent.keyboard('{Enter}');
    const hide = screen.getByRole('button', { name: 'Hide private recap' });
    expect(hide).toHaveFocus();
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    const recap = screen.getByRole('region', { name: 'Private study recap' });
    expect(within(recap).getByText('16 December 2026')).toHaveAttribute('datetime', after);
    expect(recap).toHaveTextContent('after 3 calendar days with no saved sessions');
    expect(recap).toHaveTextContent('not whether you studied on other days');
    expect(recap.querySelector('[aria-live], [role=status], a, form')).toBeNull();

    await userEvent.keyboard(' ');
    expect(showButton()).toHaveFocus();
    expect(screen.queryByText('16 December 2026')).toBeNull();
  });

  it('immediately removes shown personal values when the caller withdraws verification', async () => {
    const { rerender } = render(<StudyReturnRecap source={confirmed(before, after)} today={TODAY} />);
    await openRecap();
    expect(screen.getByText('16 December 2026')).toBeInTheDocument();
    rerender(<StudyReturnRecap source={{ kind: 'unavailable' }} today={TODAY} />);
    expect(screen.getByText(/Recap unavailable/)).toBeVisible();
    expect(screen.queryByText('16 December 2026')).toBeNull();
    expect(screen.queryByText(/no saved sessions/i)).toBeNull();
  });

  it('does not reinterpret a malformed input as empty', async () => {
    render(<StudyReturnRecap source={confirmed(before, '2026-02-29')} today={TODAY} />);
    await openRecap();
    expect(screen.getByText(/Recap unavailable/)).toBeVisible();
    expect(screen.queryByText(/no saved sessions|at least two different dates/i)).toBeNull();
  });

  it('distinguishes verified future-only and one-date snapshots', async () => {
    const { rerender } = render(<StudyReturnRecap source={confirmed('2026-12-20')} today={TODAY} />);
    await openRecap();
    expect(screen.getByText('No saved sessions dated today or earlier.')).toBeVisible();
    rerender(<StudyReturnRecap source={confirmed(before, before, '2026-12-20')} today={TODAY} />);
    expect(screen.getByText(/at least two different dates/)).toBeVisible();
    expect(screen.queryByText(/Recap unavailable/)).toBeNull();
  });

  it('recomputes when a date is edited or removed, and discards open state on unmount', async () => {
    const { rerender, unmount } = render(<StudyReturnRecap source={confirmed(before, after)} today={TODAY} />);
    await openRecap();
    rerender(<StudyReturnRecap source={confirmed('2026-12-13', after)} today={TODAY} />);
    expect(screen.getByText(/No return after a gap/)).toBeVisible();
    expect(screen.queryByText('16 December 2026')).toBeNull();
    rerender(<StudyReturnRecap source={confirmed(after)} today={TODAY} />);
    expect(screen.getByText(/at least two different dates/)).toBeVisible();
    unmount();

    render(<StudyReturnRecap source={confirmed(before, after)} today={TODAY} />);
    expect(showButton()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('16 December 2026')).toBeNull();
  });
});
