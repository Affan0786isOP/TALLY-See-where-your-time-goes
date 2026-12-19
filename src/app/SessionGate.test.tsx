import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { historyH, sampleS } from '../../tests/fixtures/history';
import type { Session } from '../domain/session';
import { App } from './App';
import type { ShellStorage } from './state';

// Gate 10 App-level rows that need History filters, the entry form and the Dashboard together.
const NOW = new Date(2026, 11, 16, 12, 0);

function setup(sessions: Session[]) {
  const store = { sessions, saves: 0, goals: [] as number[] };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: store.sessions, goalMinutes: 600 }),
    saveTheme: () => true,
    saveGoal: minutes => { store.goals.push(minutes); return true; },
    saveSessions: (next) => {
      store.saves += 1;
      store.sessions = next;
      return true;
    },
  };
  location.hash = '#/history';
  render(<App storage={storage} now={() => NOW} />);
  return { store, user: userEvent.setup() };
}

type User = ReturnType<typeof userEvent.setup>;
const filters = () => within(screen.getByRole('search', { name: 'Filter history' }));
const rows = () => screen.getAllByRole('listitem').map((li) => li.querySelector('.history-what')?.textContent);
const dashboard = async (user: User) => {
  await user.click(screen.getByRole('link', { name: 'Dashboard' }));
  return document.querySelector('.dashboard')!.textContent;
};
const history = (user: User) => user.click(screen.getByRole('link', { name: 'History' }));
const weekly = () => screen.getByRole('progressbar', { name: 'Weekly goal progress' }).getAttribute('aria-valuenow');

beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
afterEach(() => {
  vi.unstubAllGlobals();
  location.hash = '';
});

describe('History filters beside the Dashboard (F4 component rows)', () => {
  it('F4-08: applying an inverted phone draft to H leaves all four records visible', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width'), addEventListener() {}, removeEventListener() {},
    }));
    const { user } = setup(historyH);
    await user.click(screen.getByRole('button', { name: /^Filters/ }));
    const sheet = within(screen.getByRole('dialog'));
    fireEvent.change(sheet.getByLabelText('From'), { target: { value: '2026-12-16' } });
    fireEvent.change(sheet.getByLabelText('To'), { target: { value: '2026-12-13' } });
    await user.click(sheet.getByRole('button', { name: 'Show results' }));
    expect(sheet.getByRole('alert')).toHaveTextContent('Start date must be on or before end date.');
    expect(document.querySelectorAll('main .history-what')).toHaveLength(4);
    await user.click(sheet.getByRole('button', { name: 'Cancel' }));
    expect(rows()).toHaveLength(4);
  });

  it('F4-04/05/06: the combined filter leaves one row and the Dashboard unchanged; clearing restores four', async () => {
    const { user } = setup(historyH);
    expect(rows()).toHaveLength(4);
    const baseline = await dashboard(user);
    expect(weekly()).toBe('135');
    await history(user);

    await user.selectOptions(filters().getByLabelText('Subject'), 'Maths');
    fireEvent.change(filters().getByLabelText('From'), { target: { value: '2026-12-10' } });
    fireEvent.change(filters().getByLabelText('To'), { target: { value: '2026-12-16' } });
    await user.type(filters().getByLabelText('Search subject or topic'), 'Algebra');
    expect(rows()).toEqual(['MathsAlgebra']);
    expect(screen.getByText('1 match · 1 h')).toBeInTheDocument();

    expect(await dashboard(user)).toBe(baseline);
    await history(user);
    await user.click(filters().getByRole('button', { name: 'Clear all' }));
    expect(rows()).toHaveLength(4);
    expect(await dashboard(user)).toBe(baseline);
  });

  it('F4-08: a start date after the end date shows the message and keeps the last valid results; clearing restores four', async () => {
    const { user } = setup(historyH);
    // The inputs apply one at a time, so From 16 Dec alone is the last valid state (one record).
    fireEvent.change(filters().getByLabelText('From'), { target: { value: '2026-12-16' } });
    expect(rows()).toEqual(['MathsAlgebra']);
    fireEvent.change(filters().getByLabelText('To'), { target: { value: '2026-12-13' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Start date must be on or before end date.');
    expect(filters().getByLabelText('From')).toHaveAttribute('aria-invalid', 'true');
    expect(rows()).toEqual(['MathsAlgebra']);
    expect(screen.getByText('1 match · 1 h')).toBeInTheDocument();
    await user.click(filters().getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(rows()).toHaveLength(4);
    expect(screen.getByText('4 sessions')).toBeInTheDocument();
  });

  it('F4-12: a search with no match shows the empty message and a clear action, and the total stays 135', async () => {
    const { user } = setup(historyH);
    await user.type(filters().getByLabelText('Search subject or topic'), 'Biology');
    expect(screen.getByText('No matching sessions. Try another subject or date range.')).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(filters().getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    await dashboard(user);
    expect(weekly()).toBe('135');
  });

  it('F4-13/14: editing 16 Dec to Science 90 under a Maths filter leaves two results and 165 weekly; clearing shows four', async () => {
    const { user } = setup(historyH);
    await user.selectOptions(filters().getByLabelText('Subject'), 'Maths');
    expect(rows()).toHaveLength(3);
    await dashboard(user);
    expect(within(screen.getByRole('region', { name: 'Time to revise' })).getByText("You haven't studied Science for 3 days. Time to revise it!")).toBeInTheDocument();
    await history(user);

    await user.click(screen.getByRole('button', { name: /^Edit Maths · Algebra · 16 Dec 2026/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit session' });
    await user.clear(within(dialog).getByLabelText('Subject'));
    await user.type(within(dialog).getByLabelText('Subject'), 'Science');
    await user.clear(within(dialog).getByLabelText('Minutes studied'));
    await user.type(within(dialog).getByLabelText('Minutes studied'), '90');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(rows()).toEqual(['MathsGeometry', 'MathsAlgebra']);
    expect(screen.getByText('2 matches · 50 min')).toBeInTheDocument();
    await dashboard(user);
    expect(weekly()).toBe('165');
    expect(within(screen.getByRole('region', { name: 'Time to revise' })).queryByText(/Science/)).toBeNull();
    expect(screen.getByText('No revision due')).toBeInTheDocument();

    await history(user);
    await user.click(filters().getByRole('button', { name: 'Clear all' }));
    expect(rows()).toEqual(['ScienceAlgebra', 'MathsGeometry', 'ScienceMotion', 'MathsAlgebra']);
    await dashboard(user);
    expect(weekly()).toBe('165');
  });
});

describe('Dashboard after saved corrections', () => {
  it('F5-10: blanking a saved 450-minute goal keeps it across remount', async () => {
    const user = userEvent.setup();
    const saveGoal = vi.fn(() => true);
    const storage: ShellStorage = {
      load: () => ({ theme: 'system', notice: null, sessions: [], goalMinutes: 450 }),
      saveTheme: () => true, saveSessions: () => true, saveGoal,
    };
    const app = <App storage={storage} now={() => NOW} />;
    const view = render(app);
    await user.click(screen.getByRole('button', { name: 'Edit goal' }));
    const form = within(screen.getByRole('dialog'));
    await user.clear(form.getByLabelText('Hours'));
    await user.clear(form.getByLabelText('Minutes'));
    await user.click(form.getByRole('button', { name: 'Save goal' }));
    expect(form.getByText('Weekly goal is required.')).toBeVisible();
    expect(saveGoal).not.toHaveBeenCalled();
    view.unmount();
    render(app);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '450');
  });

  it.each([
    ['F3-13', 'Maths', 210, '35%', '6 h 30 min short'],
    ['F3-14', 'Science', 180, '30%', 'No revision due'],
    ['F3-15', 'Science', 120, '20%', 'No revision due'],
    ['F3-10', 'Science', 0, '0%', '10 hours short'],
  ] as const)('%s recomputes the week and alerts', async (id, subject, total, percent, feedback) => {
    const { user } = setup(id === 'F3-10' ? [{ ...sampleS[2]!, minutes: 30 }] : sampleS);
    if (id === 'F3-15' || id === 'F3-10') {
      await user.click(screen.getByRole('button', { name: /^More actions for Science/ }));
      await user.click(screen.getByRole('button', { name: 'Delete session' }));
      await user.click(screen.getByRole('button', { name: 'Delete session' }));
    } else {
      await user.click(screen.getByRole('button', { name: new RegExp('^Edit ' + subject) }));
      const form = within(screen.getByRole('dialog'));
      if (id === 'F3-13') fireEvent.change(form.getByLabelText('Minutes studied'), { target: { value: '90' } });
      else fireEvent.change(form.getByLabelText('Study date'), { target: { value: '2026-12-16' } });
      await user.click(form.getByRole('button', { name: 'Save changes' }));
    }
    if (total === 0) expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    const text = await dashboard(user);
    expect(weekly()).toBe(String(total));
    expect(text).toContain(percent);
    expect(text).toContain(feedback);
    if (total === 0) {
      expect(document.querySelectorAll('.subject-row')).toHaveLength(0);
      expect(screen.getByRole('region', { name: 'Weakest subject' })).toHaveTextContent('Insufficient data');
      expect(screen.getByRole('region', { name: 'Time to revise' })).not.toHaveTextContent('Science');
    }
  });

  it.each(['0', '30'])('V-02/03: decimal hours with %s minutes', async minutes => {
    const { store, user } = setup([]);
    await dashboard(user);
    await user.click(screen.getByRole('button', { name: 'Edit goal' }));
    const form = within(screen.getByRole('dialog'));
    const h = form.getByLabelText('Hours');
    const m = form.getByLabelText('Minutes');
    fireEvent.change(m, { target: { value: minutes } });
    fireEvent.change(h, { target: { value: '7.5' } });
    fireEvent.blur(h);
    if (minutes === '0') {
      expect(h).toHaveValue('7');
      expect(m).toHaveValue('30');
    }
    await user.click(form.getByRole('button', { name: 'Save goal' }));
    expect(store.goals).toEqual(minutes === '0' ? [450] : []);
    if (minutes === '30') {
      expect(form.getByText('Enter decimal hours or separate hours and minutes.')).toBeVisible();
      expect(document.querySelector('.goal-card')).toHaveTextContent('of 10 h');
    }
  });
});

describe('V-05: capacity ignores History filters', () => {
  it('rejects 1 Maths minute today while Maths is filtered and hidden Science holds 1,440, and keeps both records', async () => {
    const science: Session = {
      id: 'd5000000-0000-4000-8000-000000000001', studyDate: '2026-12-16', createdAt: 2, subject: 'Science', minutes: 1440, confidence: 3,
    };
    const maths: Session = {
      id: 'd5000000-0000-4000-8000-000000000002', studyDate: '2026-12-15', createdAt: 1, subject: 'Maths', minutes: 10, confidence: 3,
    };
    const { user, store } = setup([science, maths]);
    await user.selectOptions(filters().getByLabelText('Subject'), 'Maths');
    expect(rows()).toEqual(['Maths']);

    await user.click(screen.getByRole('button', { name: 'Add session' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add session' });
    await user.type(within(dialog).getByLabelText('Subject'), 'Maths');
    await user.type(within(dialog).getByLabelText('Minutes studied'), '1');
    await user.click(within(dialog).getByRole('radio', { name: '3' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save session' }));

    expect(within(dialog).getByText('Total study time for this date cannot exceed 1,440 minutes. No minutes remain on this date.')).toBeInTheDocument();
    expect(store.saves).toBe(0);
    expect(store.sessions).toEqual([science, maths]);
    expect(store.sessions.filter((s) => s.studyDate === '2026-12-16').reduce((sum, s) => sum + s.minutes, 0)).toBe(1440);
  });
});
