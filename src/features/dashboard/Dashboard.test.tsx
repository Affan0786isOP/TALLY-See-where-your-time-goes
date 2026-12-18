import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { dashboardExample, maxWeek } from '../../../tests/fixtures/dashboard';
import type { Session } from '../../domain/session';
import { Dashboard } from './Dashboard';

const TODAY = '2026-12-16';
const show = (sessions: Session[], goalMinutes = 600, extra: { unavailable?: boolean; onEditGoal?: () => void } = {}) =>
  render(<Dashboard sessions={sessions} goalMinutes={goalMinutes} today={TODAY} unavailable={extra.unavailable ?? false} onEditGoal={extra.onEditGoal ?? (() => {})} />);

const session = (over: Partial<Session>): Session => ({
  id: crypto.randomUUID(), studyDate: TODAY, createdAt: 1, subject: 'Maths', minutes: 30, confidence: 3, ...over,
});

describe('Dashboard goal progress (4.1 A, 5.7)', () => {
  it('shows the fictional 4.1 week: total, floored percent, shortfall and the range', () => {
    show(dashboardExample);
    expect(screen.getByRole('heading', { name: 'Your week' })).toBeInTheDocument();
    expect(screen.getByText('10–16 Dec 2026 · Last 7 days')).toBeInTheDocument();
    expect(screen.getByText('3 h')).toBeInTheDocument();
    expect(screen.getByText('of 10 h')).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(screen.getByText('7 h short of your goal')).toBeInTheDocument();
  });

  it('exposes one accessible progressbar whose value is capped at the goal', () => {
    show(dashboardExample);
    const bar = screen.getByRole('progressbar', { name: 'Weekly goal progress' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '600');
    expect(bar).toHaveAttribute('aria-valuenow', '180');
    expect(bar).toHaveAttribute('aria-valuetext', '30% · 3 h of 10 h');
  });

  it('floors 599 of 600 minutes to 99% and says 1 min short (F5-15)', () => {
    show([session({ minutes: 599 })]);
    expect(screen.getByText('99%')).toBeInTheDocument();
    expect(screen.getByText('1 min short of your goal')).toBeInTheDocument();
  });

  it('replaces the shortfall with Goal reached at exact completion', () => {
    show(dashboardExample, 180);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Goal reached')).toBeInTheDocument();
    expect(screen.queryByText(/short of your goal/)).toBeNull();
    expect(screen.queryByText(/over/)).toBeNull();
  });

  it('shows the overage above goal: 120%, full bar, 30 min over', () => {
    show(dashboardExample, 150);
    expect(screen.getByText('of 2 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('120%')).toBeInTheDocument();
    expect(screen.getByText('Goal reached · 30 min over')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '150');
    expect(bar).toHaveAttribute('aria-valuetext', '120% · 3 h of 2 h 30 min');
  });

  it('keeps 601 of 600 at 100% with the completion treatment (F5-30)', () => {
    show([session({ minutes: 601 })]);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('10 h 1 min', { selector: '.metric' })).toBeInTheDocument();
    expect(screen.getByText('Goal reached · 1 min over')).toBeInTheDocument();
  });

  it('keeps extreme ratios readable and the bar capped (MOB-09)', () => {
    show(maxWeek, 1);
    expect(screen.getByText('1,008,000%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuemax', '1');
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(bar).toHaveAttribute('aria-valuetext', '1,008,000% · 168 h of 1 min');
    expect(screen.getByText('Goal reached · 167 h 59 min over')).toBeInTheDocument();
  });

  it('opens the goal editor from one tap on Edit goal', async () => {
    const onEditGoal = vi.fn();
    show(dashboardExample, 600, { onEditGoal });
    await userEvent.click(screen.getByRole('button', { name: 'Edit goal' }));
    expect(onEditGoal).toHaveBeenCalledTimes(1);
  });
});

describe('Dashboard empty and failure states', () => {
  it('first visit: 0 h of 10 h, 0%, 10 h short', () => {
    show([]);
    expect(screen.getByText('0 h')).toBeInTheDocument();
    expect(screen.getByText('of 10 h')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('10 h short of your goal')).toBeInTheDocument();
    expect(screen.queryByText(/sample/i)).toBeNull();
    expect(screen.queryAllByRole('group')).toHaveLength(0);
  });

  it('excludes older sessions from progress', () => {
    show([session({ studyDate: '2026-12-01', subject: 'Science', confidence: 2, minutes: 20 })]);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('states a storage failure instead of a fake fresh week', () => {
    show([], 600, { unavailable: true });
    expect(screen.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText(/Log your first session/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit goal' })).toBeNull();
  });
});
