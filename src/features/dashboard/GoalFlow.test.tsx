import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import type { ShellStorage } from '../../app/state';
import type { Session } from '../../domain/session';
import { dashboardExample } from '../../../tests/fixtures/dashboard';

const NOON = new Date('2026-12-16T12:00:00+05:30');

function setup(opts: { sessions?: Session[]; goal?: number; fail?: boolean; now?: () => Date; saveSessions?: () => boolean } = {}) {
  const store = { goal: opts.goal ?? 600, goalWrites: [] as number[] };
  const saveSessions = vi.fn(opts.saveSessions ?? (() => true));
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: opts.sessions ?? dashboardExample, goalMinutes: store.goal }),
    saveTheme: () => true,
    saveSessions,
    saveGoal: (goal) => {
      store.goalWrites.push(goal);
      if (opts.fail) return false;
      store.goal = goal;
      return true;
    },
  };
  location.hash = '#/dashboard';
  render(<App storage={storage} now={opts.now ?? (() => NOON)} />);
  return { store, saveSessions, user: userEvent.setup() };
}

const main = () => screen.getByRole('main');
const editGoal = () => screen.getByRole('button', { name: 'Edit goal' });

describe('Dashboard in the app (4.1 A, 4.6 A)', () => {
  afterEach(() => { location.hash = ''; });

  it('shows the week against the saved goal', () => {
    setup();
    expect(within(main()).getByText('30%')).toBeInTheDocument();
    expect(within(main()).getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
  });

  it('is replaced by History without carrying its content over', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('link', { name: 'History' }));
    expect(within(main()).queryByRole('progressbar')).toBeNull();
  });

  it('saves a new goal, updates the dashboard and leaves sessions untouched (F5-11)', async () => {
    const { store, saveSessions, user } = setup();
    await user.click(editGoal());
    const dialog = screen.getByRole('dialog', { name: 'Edit weekly goal' });
    expect(main()).toHaveAttribute('inert');
    await user.clear(within(dialog).getByLabelText('Hours'));
    await user.type(within(dialog).getByLabelText('Hours'), '5');
    await user.clear(within(dialog).getByLabelText('Minutes'));
    await user.click(within(dialog).getByRole('button', { name: 'Save goal' }));
    expect(store.goalWrites).toEqual([300]);
    expect(saveSessions).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(main()).getByText('60%')).toBeInTheDocument();
    expect(within(main()).getByText("You're 2 hours short of this week's target.")).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Weekly goal saved · 5 h');
    expect(editGoal()).toHaveFocus();
  });

  it('leaves the dashboard unchanged until the goal is saved', async () => {
    const { user } = setup();
    await user.click(editGoal());
    await user.type(screen.getByLabelText('Minutes'), '5');
    expect(within(main()).getByText('30%')).toBeInTheDocument();
  });

  it('keeps the old goal and the dialog when the write fails', async () => {
    const { user } = setup({ fail: true });
    await user.click(editGoal());
    await user.clear(screen.getByLabelText('Hours'));
    await user.type(screen.getByLabelText('Hours'), '5');
    await user.click(screen.getByRole('button', { name: 'Save goal' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Your goal could not be saved.');
    expect(screen.getByLabelText('Hours')).toHaveValue('5');
    expect(within(main()).getByText('30%')).toBeInTheDocument();
  });

  it('closes a clean editor with Cancel and returns focus to Edit goal', async () => {
    const { store, user } = setup();
    await user.click(editGoal());
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.goalWrites).toEqual([]);
    expect(editGoal()).toHaveFocus();
  });

  it('asks before discarding an edited goal and can keep editing', async () => {
    const { store, user } = setup();
    await user.click(editGoal());
    await user.type(screen.getByLabelText('Minutes'), '5');
    await user.keyboard('{Escape}');
    const discard = screen.getByRole('dialog', { name: 'Discard changes?' });
    await user.click(within(discard).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Minutes')).toHaveValue('5');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.goalWrites).toEqual([]);
    expect(within(main()).getByText('30%')).toBeInTheDocument();
  });

  it('asks before leaving for History with an edited goal', async () => {
    const { user } = setup();
    await user.click(editGoal());
    await user.type(screen.getByLabelText('Minutes'), '5');
    act(() => { location.hash = '#/history'; });
    expect(await screen.findByRole('dialog', { name: 'Discard changes?' })).toBeInTheDocument();
    await waitFor(() => expect(location.hash).toBe('#/dashboard'));
  });

  it('rolls the week over at midnight without a reload (DT-01)', () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T23:59:50+05:30'), toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    try {
      setup({ now: () => new Date() });
      expect(within(main()).getByText('10–16 Dec 2026 · Last 7 days')).toBeInTheDocument();
      act(() => { vi.advanceTimersByTime(20_000); });
      expect(within(main()).getByText('11–17 Dec 2026 · Last 7 days')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
