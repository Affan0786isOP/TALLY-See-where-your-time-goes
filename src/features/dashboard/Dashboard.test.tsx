import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { confidenceCases, dashboardExample, maxWeek } from '../../../tests/fixtures/dashboard';
import type { Session } from '../../domain/session';
import { Dashboard } from './Dashboard';

const TODAY = '2026-12-16';
const show = (sessions: Session[], goalMinutes = 600, extra: { unavailable?: boolean; onEditGoal?: () => void } = {}) =>
  render(<Dashboard sessions={sessions} goalMinutes={goalMinutes} today={TODAY} unavailable={extra.unavailable ?? false} onEditGoal={extra.onEditGoal ?? (() => {})} />);

const summaries = () => within(screen.getByRole('region', { name: /Study time by subject/ }))
  .getAllByText((_, el) => el?.tagName === 'SUMMARY').map((el) => el.textContent);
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
  it('first visit: 0 h of 10 h, 0%, 10 h short and the invitation, with no invented cue', () => {
    show([]);
    expect(screen.getByText('0 h')).toBeInTheDocument();
    expect(screen.getByText('of 10 h')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('10 h short of your goal')).toBeInTheDocument();
    expect(screen.getByText('Log your first session to see how your time adds up.')).toBeInTheDocument();
    expect(screen.queryByText(/Lowest confidence/)).toBeNull();
    expect(screen.queryByText(/sample/i)).toBeNull();
    expect(screen.queryAllByRole('group')).toHaveLength(0);
  });

  it('distinguishes no recent sessions from no records and keeps the all-time weakest subject', () => {
    show([session({ studyDate: '2026-12-01', subject: 'Science', confidence: 2, minutes: 20 })]);
    expect(screen.getByText('No sessions in the last 7 days. Earlier sessions remain in History.')).toBeInTheDocument();
    expect(screen.queryByText(/Log your first session/)).toBeNull();
    expect(screen.getByText('Science')).toBeInTheDocument();
    expect(screen.getByText('2/5 on 1 Dec 2026')).toBeInTheDocument();
  });

  it('states a storage failure instead of a fake fresh week', () => {
    show([], 600, { unavailable: true });
    expect(screen.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText(/Log your first session/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit goal' })).toBeNull();
  });
});

describe('Time by subject (4.7 A+B)', () => {
  it('ranks by minutes then name and shows every duration as text', () => {
    show(dashboardExample);
    expect(screen.getByRole('heading', { name: 'Study time by subject Last 7 days' })).toBeInTheDocument();
    expect(summaries()).toEqual(['Maths1 h 30 min', 'English1 h', 'Science30 min']);
  });

  it('breaks equal minutes alphabetically', () => {
    show([session({ subject: 'Maths', minutes: 30 }), session({ subject: 'Biology', minutes: 30 }), session({ subject: 'Art', minutes: 31 })]);
    expect(summaries()).toEqual(['Art31 min', 'Biology30 min', 'Maths30 min']);
  });

  it('starts collapsed and reveals seven explicit daily values, zeros included', async () => {
    show(dashboardExample);
    const details = screen.getByText('Maths').closest('details')!;
    expect(details).not.toHaveAttribute('open');
    await userEvent.click(within(details).getByText('Maths'));
    expect(details).toHaveAttribute('open');
    const rows = within(details).getAllByRole('listitem').map((li) => li.textContent);
    expect(rows).toEqual([
      'Thu 10 Dec0 min', 'Fri 11 Dec0 min', 'Sat 12 Dec0 min', 'Sun 13 Dec0 min',
      'Mon 14 Dec0 min', 'Tue 15 Dec0 min', 'Wed 16 Dec1 h 30 min',
    ]);
  });

  it('expands each subject independently', async () => {
    show(dashboardExample);
    await userEvent.click(screen.getByText('English'));
    expect(screen.getByText('English').closest('details')).toHaveAttribute('open');
    expect(screen.getByText('Maths').closest('details')).not.toHaveAttribute('open');
  });

  it('keeps long labels whole in the text', () => {
    const long = 'Comparative Constitutional Law of Federal Republics and Their Subnational Units';
    show([session({ subject: long })]);
    expect(summaries()).toEqual([`${long}30 min`]);
  });

  it('is a chart with a text equivalent: bars are hidden from assistive technology', () => {
    const { container } = show(dashboardExample);
    const svgs = container.querySelectorAll('summary svg');
    expect(svgs).toHaveLength(3);
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
  });
});

describe('Lowest confidence (5.5)', () => {
  it('shows the all-time lowest rating with its date', () => {
    show(dashboardExample);
    expect(screen.getByRole('heading', { name: 'Weakest subject' })).toBeInTheDocument();
    expect(screen.getByText('Lowest confidence · All time')).toBeInTheDocument();
    expect(screen.getByText('1/5 on 13 Dec 2026')).toBeInTheDocument();
  });

  it('F5-19: gives the most recent low one headline and keeps other ties reachable', async () => {
    show([
      session({ subject: 'Maths', confidence: 1, studyDate: '2026-12-14' }),
      session({ subject: 'Art', confidence: 1, studyDate: '2026-12-15' }),
      session({ subject: 'Science', confidence: 4 }),
    ]);
    const cue = within(screen.getByRole('region', { name: 'Weakest subject' }));
    expect(cue.getByText('Art')).toBeVisible();
    expect(cue.getByText('1/5 on 15 Dec 2026')).toBeVisible();
    const other = cue.getByText('Maths · 1/5 on 14 Dec 2026');
    expect(other).not.toBeVisible();
    await userEvent.click(cue.getByText(/Others with the same low score/));
    expect(other).toBeVisible();
  });

  it.each(Object.keys(confidenceCases))('renders the %s confidence fixture without error', (id) => {
    show(confidenceCases[id]!);
    expect(screen.getAllByText(/Lowest confidence · All time/).length).toBeGreaterThan(0);
  });
});
