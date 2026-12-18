import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { confidenceCases, dashboardExample, maxWeek } from '../../../tests/fixtures/dashboard';
import { fourDue } from '../../../tests/fixtures/reminders';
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
    expect(screen.getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
  });

  it('exposes one accessible progressbar whose value is capped at the goal', () => {
    show(dashboardExample);
    const bar = screen.getByRole('progressbar', { name: 'Weekly goal progress' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '600');
    expect(bar).toHaveAttribute('aria-valuenow', '180');
    expect(bar).toHaveAttribute('aria-valuetext', '30% · 3 h of 10 h');
  });

  it('floors 599 of 600 minutes to 99% and says 1 minute short (F5-15)', () => {
    show([session({ minutes: 599 })]);
    expect(screen.getByText('99%')).toBeInTheDocument();
    expect(screen.getByText("You're 1 minute short of this week's target.")).toBeInTheDocument();
  });

  it('replaces the shortfall with Weekly goal reached! at exact completion', () => {
    show(dashboardExample, 180);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Weekly goal reached!')).toBeInTheDocument();
    expect(screen.queryByText(/short of this week/)).toBeNull();
    expect(screen.queryByText(/over/)).toBeNull();
  });

  it('shows the overage above goal: 120%, full bar, 30 min over (F6-22 style)', () => {
    show(dashboardExample, 150);
    expect(screen.getByText('of 2 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('120%')).toBeInTheDocument();
    expect(screen.getByText('Weekly goal reached! 30 min over')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '150');
    expect(bar).toHaveAttribute('aria-valuetext', '120% · 3 h of 2 h 30 min');
  });

  it('keeps 601 of 600 at 100% with the completion treatment (F5-30)', () => {
    show([session({ minutes: 601 })]);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('10 h 1 min', { selector: '.metric' })).toBeInTheDocument();
    expect(screen.getByText('Weekly goal reached! 1 min over')).toBeInTheDocument();
  });

  it('keeps extreme ratios readable and the bar capped (MOB-09)', () => {
    show(maxWeek, 1);
    expect(screen.getByText('1,008,000%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuemax', '1');
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(bar).toHaveAttribute('aria-valuetext', '1,008,000% · 168 h of 1 min');
    expect(screen.getByText('Weekly goal reached! 167 h 59 min over')).toBeInTheDocument();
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
    expect(screen.getByText("You're 10 hours short of this week's target.")).toBeInTheDocument();
    expect(screen.getByText('Log your first session to see how your time adds up.')).toBeInTheDocument();
    expect(screen.getByText('Insufficient data')).toBeInTheDocument();
    expect(screen.queryByText(/Lowest confidence/)).toBeNull();
    expect(screen.queryByText(/haven't studied/)).toBeNull();
    expect(screen.queryByText(/sample/i)).toBeNull();
    expect(screen.queryAllByRole('group')).toHaveLength(0);
  });

  it('distinguishes no recent sessions from no records and keeps the all-time weakest subject', () => {
    show([session({ studyDate: '2026-12-01', subject: 'Science', confidence: 2, minutes: 20 })]);
    expect(screen.getByText('No sessions in the last 7 days. Earlier sessions remain in History.')).toBeInTheDocument();
    expect(screen.queryByText(/Log your first session/)).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Weakest subject' })).getByText('Science')).toBeInTheDocument();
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

const sentence = (subject: string, days: number) => `You haven't studied ${subject} for ${days} days. Time to revise it!`;
const reminders = () => screen.getByRole('region', { name: 'Time to revise' });
const dueTexts = () => [
  ...reminders().querySelectorAll('.focus, li'),
].map((el) => el.textContent);
const live = (container: HTMLElement) => container.querySelector('[aria-live="polite"]')!;

describe('Revision reminders (4.8 A+B, 5.6)', () => {
  it('F6-11: highlights the longest gap once and lists the rest uncapped, with no dismissal or +N more', () => {
    show(fourDue);
    expect(reminders().querySelectorAll('.focus')).toHaveLength(1);
    expect(dueTexts()).toEqual([sentence('Maths', 6), sentence('English', 5), sentence('Science', 4), sentence('Art', 3)]);
    expect(within(reminders()).queryByRole('button')).toBeNull();
    expect(within(reminders()).queryByText(/more/i)).toBeNull();
    expect(reminders().querySelector('details')).toBeNull();
  });

  it('F6-01: Science studied two days ago has no reminder', () => {
    show([session({ subject: 'Science', studyDate: '2026-12-14' })]);
    expect(screen.queryByText(/haven't studied/)).toBeNull();
    expect(within(reminders()).getByText('No revision due')).toBeInTheDocument();
    expect(within(reminders()).getByText('Every logged subject was studied in the last two days or today.')).toBeInTheDocument();
  });

  it('F6-02: Science three days ago is due, as one highlighted reminder', () => {
    show([session({ subject: 'Science', studyDate: '2026-12-13' })]);
    expect(dueTexts()).toEqual([sentence('Science', 3)]);
  });

  it('F6-04: a Science session today clears the reminder even beside an older one', () => {
    show([session({ subject: 'Science', studyDate: '2026-12-13' }), session({ subject: 'Science', studyDate: TODAY })]);
    expect(screen.queryByText(/haven't studied/)).toBeNull();
  });

  it('first visit: invites the first session and invents no inactivity (F6, UX-19)', () => {
    show([]);
    expect(within(reminders()).getByText('Your first session')).toBeInTheDocument();
    expect(within(reminders()).getByText('Log a session to start tracking subjects.')).toBeInTheDocument();
    expect(screen.queryByText(/haven't studied/)).toBeNull();
  });

  it('reminders are independent of the weekly window: a 1 Dec session is due', () => {
    show([session({ subject: 'Science', studyDate: '2026-12-01' })]);
    expect(dueTexts()).toEqual([sentence('Science', 15)]);
  });

  it('SEC-03: markup-like subject names render as literal text', () => {
    const { container } = show([session({ subject: '<b>Maths</b>', studyDate: '2026-12-13' })]);
    expect(dueTexts()).toEqual([sentence('<b>Maths</b>', 3)]);
    expect(container.querySelector('b')).toBeNull();
  });

  it('goal completion never suppresses reminders, and reminders never remove the all-time low', () => {
    show([session({ subject: 'Science', studyDate: '2026-12-13', confidence: 1 }), session({ subject: 'Maths', minutes: 600 })]);
    expect(screen.getByText('Weekly goal reached! 30 min over')).toBeInTheDocument();
    expect(dueTexts()).toEqual([sentence('Science', 3)]);
    expect(within(screen.getByRole('region', { name: 'Weakest subject' })).getByText('Science')).toBeInTheDocument();
  });

  it('F6-22: completion shows the check icon, 120% text and no shortfall', () => {
    const { container } = show([session({ minutes: 720 })]);
    const status = screen.getByText('Weekly goal reached! 2 hours over');
    expect(status.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('120%')).toBeInTheDocument();
    expect(container.querySelector('.progress-fill')).toHaveStyle({ width: '100%' });
    expect(screen.queryByText(/short of/)).toBeNull();
  });

  it('does not describe future-only history as recent study or a first visit', () => {
    show([session({ studyDate: '2026-12-17' })]);
    expect(reminders()).toHaveTextContent('No sessions dated today or earlier.');
    expect(screen.queryByText(/Earlier sessions remain|Your first session/i)).toBeNull();
  });

  it('shows no reminders and no empty-state copy when saved sessions are unavailable', () => {
    show([], 600, { unavailable: true });
    expect(screen.queryByRole('region', { name: 'Time to revise' })).toBeNull();
    expect(screen.queryByText(/10 hours short/)).toBeNull();
  });
});

describe('Live feedback announcements (5.8)', () => {
  it('updates the live region when only a shorter gap changes, once per change', () => {
    const view = show(fourDue);
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {} };
    const update = (date: string) => view.rerender(<Dashboard {...props} sessions={
      fourDue.map(item => item.subject === 'Art' ? { ...item, studyDate: date } : item)
    } />);
    update('2026-12-12');
    const region = live(view.container);
    const first = region.firstChild;
    expect(region).toHaveTextContent('4 subjects due');
    update('2026-12-11');
    expect(region.firstChild).not.toBe(first);
    const second = region.firstChild;
    update('2026-12-11');
    expect(region.firstChild).toBe(second);
  });

  it('says nothing on first render', () => {
    const { container } = show(fourDue);
    expect(live(container)).toBeEmptyDOMElement();
  });

  it('announces a changed goal and the number of due subjects once, and not again on a rerender', () => {
    const view = show([session({ minutes: 60 })]);
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {} };
    view.rerender(<Dashboard {...props} sessions={[session({ minutes: 60 }), session({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 })]} />);
    const text = live(view.container).textContent;
    expect(text).toBe("Updated: You're 8 h 30 min short of this week's target. 1 subject due for revision, longest gap 3 days");
    view.rerender(<Dashboard {...props} sessions={[session({ minutes: 60 }), session({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 })]} />);
    expect(live(view.container).textContent).toBe(text);
  });

  it('announces only the part that changed', () => {
    const view = show(fourDue);
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {} };
    view.rerender(<Dashboard {...props} sessions={fourDue.slice(1)} />);
    expect(live(view.container).textContent).toBe("Updated: You're 7 h 45 min short of this week's target. 3 subjects due for revision, longest gap 5 days");
    view.rerender(<Dashboard {...props} sessions={[]} />);
    expect(live(view.container).textContent).toBe("Updated: You're 10 hours short of this week's target. No revision due");
  });

  it('is a polite atomic live region that is not a status role (App owns the save notice)', () => {
    const { container } = show([]);
    expect(live(container)).toHaveAttribute('aria-atomic', 'true');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not announce when saved sessions become available after an unavailable first render', () => {
    const view = show([], 600, { unavailable: true });
    view.rerender(<Dashboard sessions={fourDue} goalMinutes={600} today={TODAY} unavailable={false} onEditGoal={() => {}} />);
    expect(live(view.container)).toBeEmptyDOMElement();
  });
});
