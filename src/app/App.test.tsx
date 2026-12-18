import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import type { ShellStorage } from './state';

type ShellLoad = { theme: 'system' | 'light' | 'dark'; notice: string | null; loadFailed?: boolean };
const storage = (overrides: Partial<Omit<ShellStorage, 'load'>> & { load?: () => ShellLoad } = {}): ShellStorage => {
  const { load = (): ShellLoad => ({ theme: 'system', notice: null }), ...rest } = overrides;
  return {
    load: () => ({ sessions: [], goalMinutes: 600, ...load() }),
    saveTheme: () => true,
    saveSessions: () => true,
    saveGoal: () => true,
    ...rest,
  };
};

describe('App shell', () => {
  afterEach(() => {
    location.hash = '';
  });

  it('shows the route for the hash and falls back to Dashboard', () => {
    location.hash = '#/history';
    const { unmount } = render(<App storage={storage()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument();
    unmount();
    location.hash = '#/unknown';
    render(<App storage={storage()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('renders committed sessions on History and a storage failure instead of an empty list', () => {
    location.hash = '#/history';
    const session = {
      id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-16', createdAt: 1,
      subject: 'Maths', minutes: 45, confidence: 3,
    };
    const full = { ...storage(), load: () => ({ theme: 'system' as const, notice: null, sessions: [session], goalMinutes: 600 }) };
    const { unmount } = render(<App storage={full} now={() => new Date('2026-12-16T12:00:00+05:30')} />);
    expect(screen.getByRole('heading', { level: 2, name: /Today · 16 Dec 2026/ })).toBeInTheDocument();
    unmount();
    render(<App storage={storage({ load: () => ({ theme: 'system', loadFailed: true, notice: 'Storage is unavailable. Your saved data could not be loaded.' }) })} />);
    expect(screen.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeInTheDocument();
    expect(screen.queryByText('No sessions yet')).toBeNull();
  });

  it('opens the entry form from the empty History state', async () => {
    location.hash = '#/history';
    render(<App storage={storage()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add your first session' }));
    expect(screen.getByRole('dialog', { name: 'Add session' })).toBeInTheDocument();
  });

  it('applies the saved theme and saves a toggle through the storage seam', async () => {
    const saveTheme = vi.fn(() => true);
    render(<App storage={storage({ load: () => ({ theme: 'dark', notice: null }), saveTheme })} />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(saveTheme).toHaveBeenCalledWith('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('keeps the choice in memory and explains when saving fails', async () => {
    render(<App storage={storage({ saveTheme: () => false })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('status')).toHaveTextContent('could not be saved');
  });

  it('shows a new conflict notice when the stored data changes before saving', async () => {
    let notice: string | null = null;
    render(<App storage={storage({
      load: () => ({ theme: 'system', notice }),
      saveTheme: () => {
        notice = 'Saved data changed. Reload to review it before trying again.';
        return false;
      },
    })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved data changed. Reload');
  });

  it('shows a startup storage notice', () => {
    render(<App storage={storage({ load: () => ({ theme: 'system', notice: 'Saved data could not be read.' }) })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved data could not be read.');
  });
});

type Snap = ReturnType<ShellStorage['load']>;
// Stateful fake: every change publishes a new snapshot, like the real adapter.
const liveStorage = (start: Partial<Snap> = {}, fail: { save?: boolean; reset?: boolean; backupLeft?: boolean; retry?: boolean } = {}) => {
  let snap: Snap = { theme: 'system', notice: null, sessions: [], goalMinutes: 600, writable: true, backupPending: false, ...start };
  const set = (patch: Partial<Snap>) => { snap = { ...snap, ...patch }; };
  const store: ShellStorage = {
    load: () => snap,
    saveTheme: () => true,
    saveSessions: (sessions) => { if (fail.save) return false; set({ sessions }); return true; },
    saveGoal: (goalMinutes) => { set({ goalMinutes }); return true; },
    saveExams: (exams) => { if (fail.save) return false; set({ exams, hasStudyToolsData: exams.length > 0 }); return true; },
    resetConfirmed: () => {
      if (fail.reset) return 'failed';
      set({ sessions: [], goalMinutes: 600, exams: [], hasStudyToolsData: false });
      if (!fail.backupLeft) return 'success';
      set({ backupPending: true, notice: 'Reset incomplete. A recovery backup remains. Retry removing the backup.' });
      return 'incomplete';
    },
    retryBackupRemoval: () => {
      if (fail.retry) return false;
      set({ backupPending: false, notice: null });
      return true;
    },
  };
  return { store, fail };
};
const NOW = () => new Date('2026-12-16T12:00:00+05:30');
const existing = {
  id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-16', createdAt: 1,
  subject: 'History', minutes: 45, confidence: 3,
};
const clearButton = () => screen.getByRole('button', { name: 'Clear all data', hidden: false });

describe('First open: sample data and reset (SD2)', () => {
  beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
  afterEach(() => { location.hash = ''; vi.unstubAllGlobals(); });

  it('loads the three fictional sessions in one click and then disables the button with a reason', async () => {
    const { store } = liveStorage();
    render(<App storage={store} now={NOW} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load sample data' }));
    expect(store.load().sessions.map((s) => [s.subject, s.minutes, s.studyDate])).toEqual(expect.arrayContaining([
      ['Maths', 60, '2026-12-16'], ['English', 60, '2026-12-15'], ['Science', 60, '2026-12-13'],
    ]));
    expect(store.load().sessions).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveTextContent('Fictional sample data loaded');
    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(screen.getByText('1/5 on 13 Dec 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
    // The disabled button cannot keep focus, so the section heading takes it.
    expect(screen.getByRole('heading', { name: 'Sample data and reset' })).toHaveFocus();
  });

  it('keeps the sample enabled for a theme choice alone but disables it for a changed goal or existing data', () => {
    const dark = render(<App storage={liveStorage({ theme: 'dark' }).store} now={NOW} />);
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
    dark.unmount();
    const goal = render(<App storage={liveStorage({ goalMinutes: 480 }).store} now={NOW} />);
    const button = screen.getByRole('button', { name: 'Load sample data' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(/no sessions, exams or saved timer and the default 10-hour goal/);
    goal.unmount();
    render(<App storage={liveStorage({ sessions: [existing] }).store} now={NOW} />);
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
  });

  it('keeps the sample disabled when storage cannot be read, instead of assuming it is empty', () => {
    render(<App storage={liveStorage({ loadFailed: true, writable: false, notice: 'Storage is unavailable. Your saved data could not be loaded.' }).store} now={NOW} />);
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Load sample data' })).toHaveAccessibleDescription(/storage cannot be updated/);
  });

  it('reports a failed sample save without partial data or a success message', async () => {
    const { store } = liveStorage({}, { save: true });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load sample data' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was added');
    expect(screen.queryByText(/sample data loaded/i)).toBeNull();
    expect(store.load().sessions).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  });

  it('asks before clearing: Cancel and Escape change nothing and return focus to the opener', async () => {
    const { store } = liveStorage({ sessions: [existing], goalMinutes: 480 });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(clearButton());
    const dialog = screen.getByRole('dialog', { name: 'Clear all data?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(clearButton()).toHaveFocus();
    await userEvent.click(clearButton());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.load().sessions).toHaveLength(1);
    expect(store.load().goalMinutes).toBe(480);
  });

  it('clears after confirmation, restores the 10-hour default, re-enables the sample and drops stale History filters', async () => {
    const { store } = liveStorage({ sessions: [existing], goalMinutes: 480 });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(screen.getByRole('link', { name: 'History' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search subject or topic' }), 'zzz');
    await userEvent.click(screen.getByRole('link', { name: 'Dashboard' }));
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear all data' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.load().sessions).toHaveLength(0);
    expect(screen.getByText('of 10 h')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('All data cleared');
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
    expect(clearButton()).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Load sample data' }));
    await userEvent.click(screen.getByRole('link', { name: 'History' }));
    expect(screen.getByRole('searchbox', { name: 'Search subject or topic' })).toHaveValue('');
  });

  it('keeps the dialog open with an alert and no success when the data cannot be removed', async () => {
    const { store } = liveStorage({ sessions: [existing] }, { reset: true });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear all data' }));
    expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent('still saved');
    expect(screen.queryByText(/All data cleared/)).toBeNull();
    expect(store.load().sessions).toHaveLength(1);
  });

  it('reports an incomplete reset, offers only a backup retry and claims success only when it works', async () => {
    const { store, fail } = liveStorage({ sessions: [existing] }, { backupLeft: true, retry: true });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear all data' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Reset incomplete');
    expect(screen.queryByText(/All data cleared/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Retry removing backup' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be removed');
    expect(screen.getByRole('button', { name: 'Retry removing backup' })).toHaveFocus();
    fail.retry = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry removing backup' }));
    expect(screen.queryByRole('button', { name: 'Retry removing backup' })).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Recovery backup removed');
    expect(screen.getByRole('heading', { name: 'Sample data and reset' })).toHaveFocus();
  });
  const loadSample = async () => {
    const { store } = liveStorage();
    render(<App storage={store} now={NOW} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load sample data' }));
    return store;
  };
  const confirmClear = async () => {
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Clear all data?' })).getByRole('button', { name: 'Clear all data' }));
  };

  it('UX-03: the sample shows 180 minutes, 30%, 60 per subject, Science 1/5, inactive 3 days and 7 hours short', async () => {
    await loadSample();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
    expect(screen.getByText('30%')).toBeInTheDocument();
    const chart = within(screen.getByRole('region', { name: /Study time by subject/ }));
    for (const subject of ['Maths', 'English', 'Science']) {
      expect(chart.getByText(subject).closest('summary')).toHaveTextContent('1 h');
    }
    expect(within(screen.getByRole('region', { name: 'Weakest subject' })).getByText('Science')).toBeInTheDocument();
    expect(screen.getByText('1/5 on 13 Dec 2026')).toBeInTheDocument();
    expect(screen.getByText("You haven't studied Science for 3 days. Time to revise it!")).toBeInTheDocument();
    expect(screen.getByText("You're 7 hours short of this week's target.")).toBeInTheDocument();
  });

  it('UX-06: one saved Maths 90 session disables the sample with the reason and leaves the data alone', async () => {
    const maths = { ...existing, subject: 'Maths', minutes: 90 };
    const { store } = liveStorage({ sessions: [maths] });
    render(<App storage={store} now={NOW} />);
    const button = screen.getByRole('button', { name: 'Load sample data' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(/no sessions, exams or saved timer and the default 10-hour goal/);
    expect(store.load().sessions).toEqual([maths]);
  });

  it('UX-08: cancelling the reset after loading the sample keeps all three sessions and the goal', async () => {
    const store = await loadSample();
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Clear all data?' })).getByRole('button', { name: 'Cancel' }));
    expect(store.load().sessions).toHaveLength(3);
    expect(store.load().goalMinutes).toBe(600);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '180');
  });

  it('UX-09: confirming the reset after the sample and an 8-hour goal removes every record and restores 10 h', async () => {
    const store = await loadSample();
    await userEvent.click(screen.getByRole('button', { name: 'Edit goal' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit weekly goal' });
    await userEvent.clear(within(dialog).getByLabelText('Hours'));
    await userEvent.type(within(dialog).getByLabelText('Hours'), '8');
    await userEvent.clear(within(dialog).getByLabelText('Minutes'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save goal' }));
    expect(store.load().goalMinutes).toBe(480);
    await confirmClear();
    expect(store.load().sessions).toEqual([]);
    expect(store.load().goalMinutes).toBe(600);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '0% · 0 min of 10 h');
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  });

  it('UX-15 and UX-19: a fresh start is 10 hours short; logging 45 minutes makes it 9 h 15 min with no invented inactivity', async () => {
    const { store } = liveStorage();
    render(<App storage={store} now={NOW} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '0% · 0 min of 10 h');
    expect(screen.getByText("You're 10 hours short of this week's target.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add session' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add session' });
    await userEvent.type(within(dialog).getByLabelText('Subject'), 'Maths');
    await userEvent.type(within(dialog).getByLabelText('Minutes studied'), '45');
    await userEvent.click(within(dialog).getByRole('radio', { name: '3' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save session' }));
    expect(store.load().sessions).toHaveLength(1);
    expect(screen.getByText("You're 9 h 15 min short of this week's target.")).toBeInTheDocument();
    expect(screen.queryByText(/haven't studied/)).toBeNull();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45');
  });
});

describe('Study tools: exams (B1, UX-14)', () => {
  beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
  afterEach(() => { location.hash = ''; vi.unstubAllGlobals(); });

  it('saves an exam on Study tools, shows it on the Dashboard and disables sample data (B1-01, UX-14)', async () => {
    location.hash = '#/study-tools';
    const { store } = liveStorage();
    render(<App storage={store} now={NOW} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Study tools' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), 'Term assessment');
    await userEvent.type(document.querySelector('input[type=date]')!, '2026-12-20');
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(store.load().exams).toEqual([expect.objectContaining({ name: 'Term assessment', examDate: '2026-12-20' })]);
    expect(screen.getByText('4 days left')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(screen.getByRole('region', { name: 'Next exam' })).toHaveTextContent('Term assessment');
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
  });

  it('keeps the entry when saving fails and writes nothing', async () => {
    location.hash = '#/study-tools';
    const { store } = liveStorage({}, { save: true });
    render(<App storage={store} now={NOW} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), 'Term assessment');
    await userEvent.type(document.querySelector('input[type=date]')!, '2026-12-20');
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(store.load().exams).toBeUndefined();
  });

  it('counts down at midnight and on return to the tab (B1-07)', async () => {
    location.hash = '#/study-tools';
    const exams = [{ id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term assessment', subject: '', examDate: '2026-12-20' }];
    const { store } = liveStorage({ exams, hasStudyToolsData: true });
    let clock = new Date('2026-12-16T12:00:00+05:30');
    render(<App storage={store} now={() => clock} />);
    expect(screen.getByText('4 days left')).toBeInTheDocument();
    clock = new Date('2026-12-17T00:01:00+05:30');
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(screen.getByText('3 days left')).toBeInTheDocument();
  });

  it('clears exams with Clear all data and re-enables sample data (B1 reset)', async () => {
    const exams = [{ id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term assessment', subject: '', examDate: '2026-12-20' }];
    const { store } = liveStorage({ exams, hasStudyToolsData: true });
    render(<App storage={store} now={NOW} />);
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeDisabled();
    await userEvent.click(clearButton());
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear all data' }));
    expect(screen.queryByRole('region', { name: 'Next exam' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Load sample data' })).toBeEnabled();
  });
});
