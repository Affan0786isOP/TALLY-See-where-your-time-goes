import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { confidenceCases, dashboardExample, maxWeek } from '../../../tests/fixtures/dashboard';
import { fourDue } from '../../../tests/fixtures/reminders';
import type { Session } from '../../domain/session';
import { Dashboard, type DataProps } from './Dashboard';

const TODAY = '2026-12-16';
const DATA: DataProps = {
  sampleBlock: null, sampleFailed: false, backupPending: false, backupRetryFailed: false,
  onLoadSample: () => {}, onClear: () => {}, onRetryBackup: () => {},
};
const show = (sessions: Session[], goalMinutes = 600, extra: { unavailable?: boolean; onEditGoal?: () => void; data?: Partial<DataProps> } = {}) =>
  render(<Dashboard sessions={sessions} goalMinutes={goalMinutes} today={TODAY} unavailable={extra.unavailable ?? false} onEditGoal={extra.onEditGoal ?? (() => {})} data={{ ...DATA, ...extra.data }} />);

const summaries = () => within(screen.getByRole('region', { name: /Study time by subject/ }))
  .getAllByText((_, el) => el?.tagName === 'SUMMARY').map((el) => el.textContent);
const session = (over: Partial<Session>): Session => ({
  id: crypto.randomUUID(), studyDate: TODAY, createdAt: 1, subject: 'Maths', minutes: 30, confidence: 3, ...over,
});

describe('Dashboard goal progress (4.1 A, 5.7)', () => {
  it('only shows exam context for verified snapshots and respects reminder opt-out', () => {
    const props = { sessions: fourDue, goalMinutes: 600, today: TODAY, unavailable: false,
      onEditGoal: () => {}, data: DATA,
      exams: [{ id: crypto.randomUUID(), subject: 'Maths', name: 'Paper A', examDate: '2026-12-20' }] };
    const { rerender } = render(<Dashboard {...props} verifiedExams />);
    expect(screen.queryByText(/Matching exam/)).toBeNull();
    const comparison = { kind: 'confirmed-sessions' as const, sessions: fourDue };
    rerender(<Dashboard {...props} comparison={comparison} />);
    expect(screen.queryByText(/Matching exam/)).toBeNull();
    rerender(<Dashboard {...props} comparison={comparison} verifiedExams />);
    expect(screen.getByText(/Matching exam: Paper A/)).toBeVisible();
    rerender(<Dashboard {...props} comparison={comparison} verifiedExams revisionDays={null} />);
    expect(screen.queryByText('Time to revise')).toBeNull();
  });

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
    // Stage 9: the sample is only offered; nothing is loaded without the button.
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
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
    expect(document.querySelectorAll('.daily li')).toHaveLength(0);
    await userEvent.click(within(details).getByText('Maths'));
    expect(details).toHaveAttribute('open');
    const rows = (await within(details).findAllByRole('listitem')).map((li) => li.textContent);
    expect(document.querySelectorAll('.daily li')).toHaveLength(7);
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
const live = (container: HTMLElement) => within(container).getByTestId('dashboard-feedback-announcement');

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
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {}, data: DATA };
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
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {}, data: DATA };
    view.rerender(<Dashboard {...props} sessions={[session({ minutes: 60 }), session({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 })]} />);
    const text = live(view.container).textContent;
    expect(text).toBe("Updated: You're 8 h 30 min short of this week's target. 1 subject due for revision, longest gap 3 days");
    view.rerender(<Dashboard {...props} sessions={[session({ minutes: 60 }), session({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 })]} />);
    expect(live(view.container).textContent).toBe(text);
  });

  it('announces only the part that changed', () => {
    const view = show(fourDue);
    const props = { goalMinutes: 600, today: TODAY, unavailable: false, onEditGoal: () => {}, data: DATA };
    view.rerender(<Dashboard {...props} sessions={fourDue.slice(1)} />);
    expect(live(view.container).textContent).toBe("Updated: You're 7 h 45 min short of this week's target. 3 subjects due for revision, longest gap 5 days");
    view.rerender(<Dashboard {...props} sessions={[]} />);
    expect(live(view.container).textContent).toBe("Updated: You're 10 hours short of this week's target. No revision due");
  });

  it('is a polite atomic live region that is not a status role (App owns the save notice)', () => {
    const { container } = show([]);
    expect(live(container)).toHaveAttribute('aria-live', 'polite');
    expect(live(container)).toHaveAttribute('aria-atomic', 'true');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('does not announce when saved sessions become available after an unavailable first render', () => {
    const view = show([], 600, { unavailable: true });
    view.rerender(<Dashboard sessions={fourDue} goalMinutes={600} today={TODAY} unavailable={false} onEditGoal={() => {}} data={DATA} />);
    expect(live(view.container)).toBeEmptyDOMElement();
  });
});

describe('Sample data and reset controls (SD2)', () => {
  it('offers an enabled sample button that says the sample is fictional', async () => {
    const onLoadSample = vi.fn();
    show([], 600, { data: { onLoadSample } });
    const region = screen.getByRole('region', { name: 'Your data' });
    expect(within(region).getByText(/fictional/)).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Export all 0 sessions as CSV' })).toBeDisabled();
    await userEvent.click(within(region).getByRole('button', { name: 'Load sample data' }));
    expect(onLoadSample).toHaveBeenCalledTimes(1);
  });

  it('disables the sample button and explains why when data exists', () => {
    show([], 600, { data: { sampleBlock: 'Sample data is available only with no sessions.' } });
    const button = screen.getByRole('button', { name: 'Load sample data' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('Sample data is available only with no sessions.');
  });

  it('shows the controls with the sample disabled when saved sessions could not be loaded', () => {
    show([], 600, { unavailable: true, data: { sampleBlock: 'Sample data is unavailable because storage cannot be updated.' } });
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Clear all data' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /as CSV/ })).not.toBeInTheDocument();
    expect(screen.getByText(/CSV export is unavailable/)).toBeInTheDocument();
  });

  it('reports a failed sample load as an alert', () => {
    show([], 600, { data: { sampleFailed: true } });
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was added');
  });

  it('asks for clear confirmation through the callback, and offers backup retry only while pending', async () => {
    const onClear = vi.fn();
    const onRetryBackup = vi.fn();
    const view = show([], 600, { data: { onClear, onRetryBackup } });
    await userEvent.click(screen.getByRole('button', { name: 'Clear all data' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Retry removing backup' })).toBeNull();
    view.unmount();
    show([], 600, { data: { onRetryBackup, backupPending: true, backupRetryFailed: true } });
    expect(screen.getByRole('alert')).toHaveTextContent('could not be removed');
    await userEvent.click(screen.getByRole('button', { name: 'Retry removing backup' }));
    expect(onRetryBackup).toHaveBeenCalledTimes(1);
  });
});

describe('Dashboard exact 1.5 scenarios (F5-03..09, F5-16..20, F5-25, F5-32)', () => {
  const fill = () => (screen.getByRole('progressbar', { name: 'Weekly goal progress' }).firstElementChild as HTMLElement).style.width;
  const headline = () => within(screen.getByRole('region', { name: 'Weakest subject' }));

  it('F5-03: Maths 60, Science 30, English 45 today give 2 h 15 min and chart rows 60/45/30', () => {
    show([session({ subject: 'Maths', minutes: 60 }), session({ subject: 'Science', minutes: 30 }), session({ subject: 'English', minutes: 45 })]);
    expect(screen.getByText('2 h 15 min')).toBeInTheDocument();
    expect(summaries()).toEqual(['Maths1 h', 'English45 min', 'Science30 min']);
  });

  it('F5-04: a session before the window adds nothing to the chart or total', () => {
    show([session({ subject: 'Science', minutes: 60, studyDate: '2026-12-09' }), session({ subject: 'Maths', minutes: 30 })]);
    expect(summaries()).toEqual(['Maths30 min']);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '30');
  });

  it('F5-05: a fresh start shows the empty chart, 0 min, a 10 h goal, 0% and 10 hours short', () => {
    show([]);
    expect(screen.getByText('Log your first session to see how your time adds up.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '0% · 0 min of 10 h');
    expect(screen.getByText('of 10 h')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText("You're 10 hours short of this week's target.")).toBeInTheDocument();
  });

  it.each([
    ['F5-06', 180, 600, '30%', '30%', "You're 7 hours short of this week's target."],
    ['F5-07', 450, 600, '75%', '75%', "You're 2 h 30 min short of this week's target."],
    ['F5-25', 200, 600, '33%', '33.333333333333336%', "You're 6 h 40 min short of this week's target."],
    ['F5-08', 600, 600, '100%', '100%', 'Weekly goal reached!'],
    ['F5-09', 720, 600, '120%', '100%', 'Weekly goal reached! 2 hours over'],
  ])('%s: %i of %i minutes shows %s, bar %s and its message', (_id, minutes, goal, percent, width, text) => {
    show([session({ minutes })], goal);
    expect(screen.getByText(percent)).toBeInTheDocument();
    expect(fill()).toBe(width);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('F5-16: Maths 1,5,5 and Science 2,2,2 name Maths at 1/5', () => {
    show([1, 5, 5].map((confidence, i) => session({ subject: 'Maths', confidence, studyDate: `2026-12-1${i}` }))
      .concat([2, 2, 2].map((confidence) => session({ subject: 'Science', confidence }))));
    expect(headline().getByText('Maths')).toBeInTheDocument();
    expect(headline().getByText('1/5 on 10 Dec 2026')).toBeInTheDocument();
    expect(headline().queryByText(/Others with the same low score/)).toBeNull();
  });

  it('F5-17: an older low rating outside the week still names Science with its date', () => {
    show([session({ subject: 'Science', confidence: 1, studyDate: '2026-12-01', minutes: 20 }), session({ subject: 'Maths', confidence: 3, minutes: 45 })]);
    expect(headline().getByText('Science')).toBeInTheDocument();
    expect(headline().getByText('1/5 on 1 Dec 2026')).toBeInTheDocument();
    expect(summaries()).toEqual(['Maths45 min']);
  });

  it('F5-18: equal lows break by the lower average, so Science (mean 2) beats Maths (mean 3)', () => {
    show([
      session({ subject: 'Maths', confidence: 1, studyDate: '2026-12-10' }), session({ subject: 'Maths', confidence: 5, studyDate: '2026-12-11' }),
      session({ subject: 'Science', confidence: 1, studyDate: '2026-12-10' }), session({ subject: 'Science', confidence: 3, studyDate: '2026-12-11' }),
    ]);
    expect(headline().getByText('Science')).toBeInTheDocument();
    expect(headline().getByText('Maths · 1/5 on 10 Dec 2026')).not.toBeVisible();
  });

  it('F5-20: a full tie on rating, mean and date is ordered alphabetically', () => {
    show([session({ subject: 'Maths', confidence: 1, studyDate: '2026-12-15' }), session({ subject: 'English', confidence: 1, studyDate: '2026-12-15' })]);
    expect(headline().getByText('English')).toBeInTheDocument();
    expect(headline().getByText('Maths · 1/5 on 15 Dec 2026')).not.toBeVisible();
  });

  it('F5-32: the all-time low keeps its own date, not the latest session', () => {
    show([
      session({ subject: 'Science', confidence: 1, studyDate: '2026-12-01' }), session({ subject: 'Science', confidence: 1, studyDate: '2026-12-08' }),
      session({ subject: 'Science', confidence: 4, studyDate: '2026-12-15' }),
    ]);
    expect(headline().getByText('1/5 on 8 Dec 2026')).toBeInTheDocument();
  });

  it('F5-33: the label comes from the newest created record, and the reminder uses it', () => {
    const both = [
      session({ subject: 'maths', studyDate: '2026-12-13', createdAt: 1 }),
      session({ subject: 'Maths', studyDate: '2026-12-12', createdAt: 2 }),
    ];
    const { unmount } = show(both);
    expect(summaries()).toEqual(['Maths1 h']);
    expect(dueTexts()).toEqual([sentence('Maths', 3)]);
    unmount();
    show(both.slice(0, 1));
    expect(summaries()).toEqual(['maths30 min']);
    expect(dueTexts()).toEqual([sentence('maths', 3)]);
  });
});

describe('Dashboard streak and next exam (B3, B1)', () => {
  const run = (...days: string[]) => days.map((studyDate) => session({ studyDate }));
  const exam = (examDate: string, name = 'Term test') => ({ id: crypto.randomUUID(), name, subject: 'Maths', examDate });
  const showWith = (sessions: Session[], exams: ReturnType<typeof exam>[] = []) =>
    render(<Dashboard sessions={sessions} exams={exams} goalMinutes={600} today={TODAY} unavailable={false} onEditGoal={() => {}} data={DATA} />);
  const streak = () => screen.getByRole('region', { name: 'Study streak' });

  it('shows the current and longest streak with a labelled seven-day strip (B3-01)', () => {
    showWith(run('2026-12-14', '2026-12-15', TODAY));
    expect(within(streak()).getByText('3 days')).toBeInTheDocument();
    expect(within(streak()).getByText(/Longest: 3 days/)).toBeInTheDocument();
    const days = within(streak()).getAllByRole('listitem');
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toHaveTextContent('Wed 16 Dec');
    expect(days.at(-1)).toHaveTextContent('Studied');
    expect(days[0]).toHaveTextContent('No study');
  });

  it('keeps yesterday-ending runs alive and shows a gap as no current streak (B3-02, B3-03)', () => {
    const { unmount } = showWith(run('2026-12-13', '2026-12-14', '2026-12-15'));
    expect(within(streak()).getByText('3 days')).toBeInTheDocument();
    unmount();
    showWith(run('2026-12-12', '2026-12-13', '2026-12-14', TODAY));
    expect(within(streak()).getByText('1 day')).toBeInTheDocument();
    expect(within(streak()).getByText(/Longest: 3 days/)).toBeInTheDocument();
  });

  it('says there is no current streak when the last study day was before yesterday', () => {
    showWith(run('2026-12-13', '2026-12-14'));
    expect(within(streak()).getByText('0 days')).toBeInTheDocument();
    expect(within(streak()).getByText(/Longest: 2 days/)).toBeInTheDocument();
  });

  it('hides the streak when nothing was ever studied (B3-10)', () => {
    showWith([]);
    expect(screen.queryByRole('region', { name: 'Study streak' })).toBeNull();
  });

  it('shows the next exam prominently with its countdown and subject (B1-01)', () => {
    showWith([], [exam('2026-12-20'), exam('2026-12-18', 'Soon')]);
    const next = screen.getByRole('region', { name: 'Next exam' });
    expect(next).toHaveTextContent('Soon');
    expect(next).toHaveTextContent('2 days left');
    expect(next).toHaveTextContent('Maths · 18 December 2026');
    expect(within(next).getByRole('link', { name: 'Manage exams' })).toHaveAttribute('href', '#/study-tools');
  });

  it('shows Today on the exam day and omits the card when every exam is past (B1-02, B1-03)', () => {
    const { unmount } = showWith([], [exam(TODAY)]);
    expect(screen.getByRole('region', { name: 'Next exam' })).toHaveTextContent('Today');
    unmount();
    showWith([], [exam('2026-12-15')]);
    expect(screen.queryByRole('region', { name: 'Next exam' })).toBeNull();
  });
});
