import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import type { ShellStorage } from '../../app/state';
import type { Session } from '../../domain/session';

// App-level mutation and rollover journeys (1.5 F5-21/22/33, F6-02/05/06/07/08/10/13/14/17/19/20/21, DT-01/05).
const at = (iso: string) => new Date(`${iso}T12:00:00+05:30`);
let current = at('2026-12-16');
// Each journey drives several dialogs through userEvent, which is slow under jsdom.
vi.setConfig({ testTimeout: 30_000 });

function setup(sessions: Session[] = [], goal = 600) {
  const store = { sessions, goal, goalWrites: [] as number[], saves: 0 };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: store.sessions, goalMinutes: store.goal }),
    saveTheme: () => true,
    saveGoal: (next) => { store.goalWrites.push(next); store.goal = next; return true; },
    saveSessions: (next) => { store.saves += 1; store.sessions = next; return true; },
  };
  location.hash = '#/dashboard';
  render(<App storage={storage} now={() => current} />);
  return { store, user: userEvent.setup() };
}
type User = ReturnType<typeof userEvent.setup>;

const advanceTo = (iso: string) => {
  current = at(iso);
  act(() => { window.dispatchEvent(new Event('focus')); });
};
const row = (over: Partial<Session> & Pick<Session, 'subject' | 'studyDate'>): Session => ({
  id: crypto.randomUUID(), createdAt: 1, minutes: 30, confidence: 3, ...over,
});
const sentence = (subject: string, days: number) => `You haven't studied ${subject} for ${days} days. Time to revise it!`;
const region = (name: string | RegExp) => within(screen.getByRole('region', { name }));
const revise = () => region('Time to revise');
const weakest = () => region('Weakest subject');
const chart = () => region(/Study time by subject/);
const go = async (user: User, link: 'Dashboard' | 'History') => { await user.click(screen.getByRole('link', { name: link })); };

async function add(user: User, v: { subject: string; minutes: string; confidence: string; date?: string }) {
  await user.click(screen.getByRole('button', { name: 'Add session' }));
  const dialog = await screen.findByRole('dialog', { name: 'Add session' });
  await user.type(within(dialog).getByLabelText('Subject'), v.subject);
  await user.type(within(dialog).getByLabelText('Minutes studied'), v.minutes);
  await user.click(within(dialog).getByRole('radio', { name: v.confidence }));
  if (v.date) {
    await user.clear(within(dialog).getByLabelText('Study date'));
    await user.type(within(dialog).getByLabelText('Study date'), v.date);
  }
  await user.click(within(dialog).getByRole('button', { name: 'Save session' }));
  return dialog;
}
async function remove(user: User, label: RegExp, nth = 0) {
  await go(user, 'History');
  await user.click(screen.getAllByRole('button', { name: label })[nth]!);
  await user.click(screen.getByRole('button', { name: 'Delete session' }));
  await screen.findByRole('dialog', { name: 'Delete this session?' });
  await user.click(within(screen.getByRole('dialog', { name: 'Delete this session?' })).getByRole('button', { name: 'Delete session' }));
  await go(user, 'Dashboard');
}

beforeEach(() => { vi.stubGlobal('isSecureContext', true); current = at('2026-12-16'); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('Revision reminders through add and delete (F6-02, F6-20, F6-21, F6-10)', () => {
  it('F6-02 → F6-20 → F6-21: a backdated first entry warns at once, a new one clears it, deleting it brings it back', async () => {
    const { user, store } = setup();
    await add(user, { subject: 'Science', minutes: '45', confidence: '3', date: '2026-12-13' });
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();

    await add(user, { subject: 'Science', minutes: '30', confidence: '4' });
    expect(revise().queryByText(/haven't studied/)).toBeNull();
    expect(revise().getByText('No revision due')).toBeInTheDocument();
    expect(chart().getByText('Science').closest('summary')).toHaveTextContent('1 h 15 min');
    expect(store.sessions).toHaveLength(2);

    await remove(user, /^More actions for Science · 16 Dec 2026 · 30 min/);
    expect(store.sessions).toHaveLength(1);
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();
    expect(chart().queryByText('Science')).toBeInTheDocument();
    expect(chart().getByText('Science').closest('summary')).toHaveTextContent('45 min');
  });

  it('F6-10: rejects a future date; the stored data and the 3-day warning stay', async () => {
    const { user, store } = setup([row({ subject: 'Science', studyDate: '2026-12-13' })]);
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();
    const dialog = await add(user, { subject: 'Science', minutes: '30', confidence: '3', date: '2026-12-17' });
    expect(within(dialog).getByText(/Enter a valid date from 1 January 2000 to 16 December 2026/)).toBeInTheDocument();
    expect(store.saves).toBe(0);
    expect(store.sessions).toHaveLength(1);
  });

  it('F6-08: deleting the only Science session leaves no warning', async () => {
    const { user, store } = setup([row({ subject: 'Science', studyDate: '2026-12-13' })]);
    await remove(user, /^More actions for Science/);
    expect(store.sessions).toEqual([]);
    expect(revise().queryByText(/haven't studied/)).toBeNull();
    expect(revise().getByText('Your first session')).toBeInTheDocument();
  });

  it('F6-05: deleting the newest of two Science sessions restores the 3-day warning', async () => {
    setup([
      row({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 }),
      row({ subject: 'Science', studyDate: '2026-12-16', minutes: 40 }),
    ]);
    expect(revise().queryByText(/haven't studied/)).toBeNull();
    const user = userEvent.setup();
    await remove(user, /^More actions for Science · 16 Dec 2026 · 40 min/);
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();
  });

  it('F6-06 and F6-07: moving the newest session older restores the warning; moving the oldest to today clears it', async () => {
    const { user, store } = setup([
      row({ subject: 'Science', studyDate: '2026-12-13', minutes: 30 }),
      row({ subject: 'Science', studyDate: '2026-12-16', minutes: 40 }),
    ]);
    const moveDate = async (label: RegExp, date: string) => {
      await go(user, 'History');
      await user.click(screen.getByRole('button', { name: label }));
      const dialog = await screen.findByRole('dialog', { name: 'Edit session' });
      await user.clear(within(dialog).getByLabelText('Study date'));
      await user.type(within(dialog).getByLabelText('Study date'), date);
      await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
      await go(user, 'Dashboard');
    };
    await moveDate(/^Edit Science · 16 Dec 2026 · 40 min/, '2026-12-12');
    expect(store.sessions.map((s) => s.studyDate).sort()).toEqual(['2026-12-12', '2026-12-13']);
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();
    await moveDate(/^Edit Science · 13 Dec 2026 · 30 min/, '2026-12-16');
    expect(revise().queryByText(/haven't studied/)).toBeNull();
  });
});

describe('Weakest subject follows edits and deletes (F5-21, F5-22)', () => {
  const seed = () => [
    row({ subject: 'Science', studyDate: '2026-12-16', confidence: 1, minutes: 20 }),
    row({ subject: 'Maths', studyDate: '2026-12-16', confidence: 2, minutes: 25 }),
  ];

  it('F5-21: raising Science to 4 makes Maths the weakest', async () => {
    const { user } = setup(seed());
    expect(weakest().getByText('Science')).toBeInTheDocument();
    await go(user, 'History');
    await user.click(screen.getByRole('button', { name: /^Edit Science/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit session' });
    await user.click(within(dialog).getByRole('radio', { name: '4' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await go(user, 'Dashboard');
    expect(weakest().getByText('Maths')).toBeInTheDocument();
    expect(weakest().getByText('2/5 on 16 Dec 2026')).toBeInTheDocument();
  });

  it('F5-22: deleting Science makes Maths the weakest', async () => {
    const { user } = setup(seed());
    await remove(user, /^More actions for Science/);
    expect(weakest().getByText('Maths')).toBeInTheDocument();
    expect(weakest().queryByText('Science')).toBeNull();
  });
});

describe('Subject spelling after mutation (F5-33, 5.4)', () => {
  it('shows the newest-created spelling everywhere, and reverts when that record is deleted', async () => {
    const { user } = setup();
    advanceTo('2026-12-15');
    await add(user, { subject: 'maths', minutes: '30', confidence: '1' });
    advanceTo('2026-12-16');
    await add(user, { subject: 'Maths', minutes: '30', confidence: '1' });
    expect(chart().getAllByText('Maths')).toHaveLength(1);
    expect(chart().getByText('Maths').closest('summary')).toHaveTextContent('1 h');
    expect(chart().queryByText('maths')).toBeNull();

    advanceTo('2026-12-19');
    expect(revise().getByText(sentence('Maths', 3))).toBeInTheDocument();

    await go(user, 'History');
    const filter = screen.getByLabelText('Subject');
    expect(within(filter).getAllByRole('option').map((o) => o.textContent)).toEqual(['All subjects', 'Maths']);
    await go(user, 'Dashboard');

    await remove(user, /^More actions for Maths · 16 Dec 2026 · 30 min/);
    expect(chart().getByText('maths')).toBeInTheDocument();
    expect(chart().queryByText('Maths')).toBeNull();
    expect(revise().getByText(sentence('maths', 4))).toBeInTheDocument();
    await go(user, 'History');
    expect(within(screen.getByLabelText('Subject')).getAllByRole('option').map((o) => o.textContent)).toEqual(['All subjects', 'maths']);
  });
});

describe('Goal feedback through mutation (F6-13, F6-14, F6-17, F6-19)', () => {
  it('F6-13 then F6-14: adding 120 minutes moves 7 hours short to 5, and deleting it returns to 7', async () => {
    const { user } = setup([row({ subject: 'Maths', studyDate: '2026-12-16', minutes: 180 })]);
    expect(screen.getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
    await add(user, { subject: 'English', minutes: '120', confidence: '3' });
    expect(screen.getByText("You're 5 hours short of this week's target.")).toBeInTheDocument();
    await remove(user, /^More actions for English/);
    expect(screen.getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
  });

  it('F6-19 and F5-24: a blank goal is rejected and the 7-hour shortfall and saved goal remain', async () => {
    const { user, store } = setup([row({ subject: 'Maths', studyDate: '2026-12-16', minutes: 180 })]);
    await user.click(screen.getByRole('button', { name: 'Edit goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit weekly goal' });
    await user.clear(within(dialog).getByLabelText('Hours'));
    await user.clear(within(dialog).getByLabelText('Minutes'));
    await user.click(within(dialog).getByRole('button', { name: 'Save goal' }));
    expect(within(dialog).getByText('Weekly goal is required.')).toBeInTheDocument();
    expect(store.goalWrites).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
    expect(store.goal).toBe(600);
  });

  it('F6-17: changing the goal to 5 hours turns 7 hours short into 2', async () => {
    const { user } = setup([row({ subject: 'Maths', studyDate: '2026-12-16', minutes: 180 })]);
    await user.click(screen.getByRole('button', { name: 'Edit goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit weekly goal' });
    await user.clear(within(dialog).getByLabelText('Hours'));
    await user.type(within(dialog).getByLabelText('Hours'), '5');
    await user.clear(within(dialog).getByLabelText('Minutes'));
    await user.click(within(dialog).getByRole('button', { name: 'Save goal' }));
    expect(screen.getByText("You're 2 hours short of this week's target.")).toBeInTheDocument();
  });
});

describe('Calendar rollover with data (DT-01, DT-05)', () => {
  it('DT-01: a 60-minute session on 10 Dec drops out of the weekly total on 17 Dec', () => {
    setup([row({ subject: 'Maths', studyDate: '2026-12-10', minutes: 60 })]);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
    advanceTo('2026-12-17');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('11–17 Dec 2026 · Last 7 days')).toBeInTheDocument();
  });

  it('DT-05: Science studied 14 Dec shows no warning on 16 Dec, then the 3-day warning on 17 Dec after the tab resumes', () => {
    setup([row({ subject: 'Science', studyDate: '2026-12-14' })]);
    expect(revise().queryByText(/haven't studied/)).toBeNull();
    advanceTo('2026-12-17');
    expect(revise().getByText(sentence('Science', 3))).toBeInTheDocument();
  });
});
