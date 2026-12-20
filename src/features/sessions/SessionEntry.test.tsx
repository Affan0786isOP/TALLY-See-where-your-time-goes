import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import type { ShellStorage } from '../../app/state';
import type { Session } from '../../domain/session';

const NOW = new Date(2026, 11, 16, 12, 0);
const maths = (over: Partial<Session> = {}): Session => ({
  id: '30d61822-d199-495c-a48f-6857ba3c88ac', createdAt: 1, studyDate: '2026-12-16', minutes: 180, confidence: 3, subject: 'Maths', ...over,
});

function setup(sessions: Session[] = [], opts: { fail?: boolean; now?: () => Date } = {}) {
  const store = { sessions, saves: 0 };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: store.sessions, goalMinutes: 600 }),
    saveTheme: () => true,
    saveGoal: () => true,
    saveSessions: (next) => {
      store.saves += 1;
      if (opts.fail) return false;
      store.sessions = next;
      return true;
    },
  };
  const user = userEvent.setup();
  render(<App storage={storage} now={opts.now ?? (() => NOW)} />);
  return { store, user };
}

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Add session' }));
  return screen.findByRole('dialog', { name: 'Add session' });
};
const fillValid = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText('Subject'), 'Maths');
  await user.click(screen.getByRole('button', { name: '45 minutes' }));
  await user.click(screen.getByRole('radio', { name: '3' }));
};

// jsdom exposes randomUUID but does not model secure browsing contexts.
beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
afterEach(() => {
  vi.unstubAllGlobals();
  location.hash = '';
});

describe('session entry form (4.2 B+)', () => {
  it('NAV-01: opens in one tap with only the date prefilled and focus on Subject', async () => {
    const { user } = setup();
    const dialog = await open(user);
    expect(screen.getByLabelText('Subject')).toHaveFocus();
    expect(screen.getByLabelText('Subject')).toHaveValue('');
    expect(screen.getByLabelText('Study date')).toHaveValue('2026-12-16');
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('');
    expect(within(dialog).getAllByRole('radio').every((r) => !(r as HTMLInputElement).checked)).toBe(true);
    expect(within(dialog).getByRole('group', { name: 'Confidence' }))
      .toHaveAccessibleDescription('1 is low confidence; 5 is high confidence.');
    expect(within(dialog).queryByText(/After saving/)).not.toBeInTheDocument();
  });

  it('F1-02: shows each required message, links it to the field and focuses the first invalid one', async () => {
    const { user, store } = setup();
    await open(user);
    await user.clear(screen.getByLabelText('Study date'));
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(screen.getByText('Subject is required.')).toBeInTheDocument();
    expect(screen.getByText('Study duration is required.')).toBeInTheDocument();
    expect(screen.getByText('Study date is required.')).toBeInTheDocument();
    expect(screen.getByText('Select a confidence rating.')).toBeInTheDocument();
    expect(screen.getByLabelText('Subject')).toHaveFocus();
    expect(screen.getByLabelText('Subject')).toHaveAccessibleDescription('Subject is required.');
    expect(screen.getByLabelText('Subject')).toHaveAttribute('aria-invalid', 'true');
    expect(store.saves).toBe(0);
  });

  it('F1-05/06/07: rejects unusable minutes and keeps the draft', async () => {
    const { user } = setup();
    await open(user);
    await user.type(screen.getByLabelText('Subject'), 'Maths');
    for (const bad of ['0', '45.5', '1441']) {
      await user.clear(screen.getByLabelText('Minutes studied'));
      await user.type(screen.getByLabelText('Minutes studied'), bad);
      await user.click(screen.getByRole('button', { name: 'Save session' }));
      expect(screen.getByText('Enter a whole number from 1 to 1,440 minutes.')).toBeInTheDocument();
    }
    expect(screen.getByLabelText('Subject')).toHaveValue('Maths');
  });

  it('presets replace the editable duration and select with aria-pressed', async () => {
    const { user } = setup();
    await open(user);
    await user.type(screen.getByLabelText('Minutes studied'), '7');
    await user.click(screen.getByRole('button', { name: '30 minutes' }));
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('30');
    expect(screen.getByRole('button', { name: '30 minutes' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '60 minutes' }));
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('60');
    expect(screen.getByRole('button', { name: '30 minutes' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('previews the new weekly total only for valid drafts inside the window', async () => {
    const { user } = setup([maths()]);
    await open(user);
    expect(screen.queryByText(/After saving/)).not.toBeInTheDocument();
    await fillValid(user);
    expect(screen.getByText('After saving · 3 h 45 min · 37%')).toBeInTheDocument();
    fireDate(screen.getByLabelText('Study date'), '2026-12-09');
    await waitFor(() => expect(screen.queryByText(/After saving/)).not.toBeInTheDocument());
  });

  it('F1-01: saves one record, closes, announces success and persists before publishing', async () => {
    const { user, store } = setup();
    await open(user);
    await fillValid(user);
    await user.type(screen.getByLabelText('Topic (optional)'), ' Algebra ');
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(store.sessions).toHaveLength(1);
    expect(store.sessions[0]).toMatchObject({ subject: 'Maths', topic: 'Algebra', minutes: 45, confidence: 3, studyDate: '2026-12-16', createdAt: NOW.getTime() });
    expect(store.sessions[0]!.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Session saved · Maths · 45 min');
    expect(screen.getByRole('button', { name: 'Add session' })).toHaveFocus();
  });

  it('clears the status before announcing an identical save again', async () => {
    const { user, store } = setup();
    const status = screen.getByRole('status');
    for (let count = 1; count <= 2; count++) {
      await open(user);
      expect(status).not.toHaveTextContent('Session saved');
      await fillValid(user);
      await user.click(screen.getByRole('button', { name: 'Save session' }));
      expect(status).toHaveTextContent('Session saved · Maths · 45 min');
      expect(store.sessions).toHaveLength(count);
    }
  });

  it('F1-16: keeps three differently spelled subjects as three sessions', async () => {
    const { user, store } = setup();
    for (const subject of ['Maths', 'maths', ' Maths ']) {
      await open(user);
      await user.type(screen.getByLabelText('Subject'), subject);
      await user.click(screen.getByRole('button', { name: '45 minutes' }));
      await user.click(screen.getByRole('radio', { name: '3' }));
      await user.click(screen.getByRole('button', { name: 'Save session' }));
    }
    expect(store.sessions).toHaveLength(3);
    expect(store.sessions.reduce((sum, s) => sum + s.minutes, 0)).toBe(135);
  });

  it('F1-18: rejects an entry above the daily capacity', async () => {
    const { user } = setup([maths({ minutes: 1000 })]);
    await open(user);
    await user.type(screen.getByLabelText('Subject'), 'Science');
    await user.type(screen.getByLabelText('Minutes studied'), '441');
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(screen.getByText('Total study time for this date cannot exceed 1,440 minutes. You can add up to 440 more minutes.')).toBeInTheDocument();
  });

  it.each(['2000-01-01', '2024-02-29'])('F1-11/12: saves %s once with zero weekly minutes', async date => {
    const { user, store } = setup();
    await open(user);
    await fillValid(user);
    fireDate(screen.getByLabelText('Study date'), date);
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(store.sessions).toHaveLength(1);
    expect(store.sessions[0]).toMatchObject({ studyDate: date, minutes: 45 });
    expect(screen.getByRole('progressbar', { name: 'Weekly goal progress' })).toHaveAttribute('aria-valuenow', '0');
  });

  it('F1-15: omits an empty topic from the saved 45-minute record', async () => {
    const { user, store } = setup();
    await open(user);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(store.sessions).toHaveLength(1);
    expect(store.sessions[0]).toMatchObject({ subject: 'Maths', minutes: 45 });
    expect(store.sessions[0]).not.toHaveProperty('topic');
  });

  it('F1-25: a custom Robotics subject saved at 1 minute and confidence 5 appears as 1 min and 5/5', async () => {
    const { user, store } = setup();
    await open(user);
    await user.type(screen.getByLabelText('Subject'), 'Robotics');
    await user.type(screen.getByLabelText('Minutes studied'), '1');
    await user.click(screen.getByRole('radio', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(store.sessions).toMatchObject([{ subject: 'Robotics', minutes: 1, confidence: 5 }]);
    await user.click(screen.getByRole('link', { name: 'History' }));
    const row = screen.getByText('Robotics', { selector: '.history-subject' }).closest('li')!;
    expect(within(row).getByText('1 min')).toBeInTheDocument();
    expect(within(row).getByText('Confidence 5/5')).toBeInTheDocument();
  });

  it('ST-05: a failed write keeps the draft, shows the failure and saves nothing', async () => {
    const { user, store } = setup([], { fail: true });
    await open(user);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(screen.getByLabelText('Subject')).toHaveValue('Maths');
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('45');
    expect(store.sessions).toHaveLength(0);
    expect(screen.getByRole('status')).not.toHaveTextContent('Session saved');
  });

  it('SEC-01/02: stores markup as literal text', async () => {
    const { user, store } = setup();
    await open(user);
    await user.type(screen.getByLabelText('Subject'), '<b>Maths</b>');
    await user.type(screen.getByLabelText('Topic (optional)'), '<img src=x onerror=alert(1)>');
    await user.click(screen.getByRole('button', { name: '45 minutes' }));
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(store.sessions[0]).toMatchObject({ subject: '<b>Maths</b>', topic: '<img src=x onerror=alert(1)>' });
    expect(screen.getByRole('status')).toHaveTextContent('<b>Maths</b>');
    // Dashboard illustrations are legitimate images; the submitted markup must never become an element.
    expect(document.querySelector('b, img[src="x"], [onerror]')).toBeNull();
    await user.click(screen.getByRole('link', { name: 'History' }));
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeVisible();
    expect(document.querySelector('b, img[src="x"], [onerror]')).toBeNull();
  });

  it('suggests earlier subjects through the subject list', async () => {
    setup([maths({ subject: 'Science' })]);
    await userEvent.click(screen.getByRole('button', { name: 'Add session' }));
    expect(document.querySelector('datalist option[value="Science"]')).not.toBeNull();
  });
});

describe('leaving the form (2.5, UX-18)', () => {
  it('UX-18b: closes a pristine form at once, also after restoring prefilled values', async () => {
    const { user } = setup();
    await open(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await open(user);
    await user.type(screen.getByLabelText('Subject'), 'x');
    await user.clear(screen.getByLabelText('Subject'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add session' })).toHaveFocus();
  });

  it('UX-18a: a changed draft asks before Cancel; staying keeps it, discarding closes', async () => {
    const { user } = setup();
    await open(user);
    await user.click(screen.getByRole('button', { name: '45 minutes' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    const confirm = screen.getByRole('dialog', { name: 'Discard this session?' });
    await user.click(within(confirm).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('45');
    await user.keyboard('{Escape}');
    await user.click(within(screen.getByRole('dialog', { name: 'Discard this session?' })).getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).not.toHaveTextContent('Session saved');
  });

  it('UX-18a: dirty in-app navigation is held until the user discards, then resumes', async () => {
    const { user } = setup();
    location.hash = '#/dashboard';
    await open(user);
    await user.click(screen.getByRole('button', { name: '45 minutes' }));
    location.hash = '#/history';
    const confirm = await screen.findByRole('dialog', { name: 'Discard this session?' });
    await waitFor(() => expect(location.hash).toBe('#/dashboard'));
    await user.click(within(confirm).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    location.hash = '#/history';
    const again = await screen.findByRole('dialog', { name: 'Discard this session?' });
    await waitFor(() => expect(location.hash).toBe('#/dashboard'));
    await user.click(within(again).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(location.hash).toBe('#/history'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument());
  });

  it('a pristine form closes when the route changes', async () => {
    const { user } = setup();
    await open(user);
    act(() => {
      location.hash = '#/history';
      dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument();
  });

  it('UX-18c: a successful save never asks to discard', async () => {
    const { user } = setup();
    await open(user);
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('local midnight (5.3)', () => {
  it('shows the submit-time date limit before the midnight timer fires', async () => {
    let now = NOW;
    const { user } = setup([], { now: () => now });
    await open(user);
    await fillValid(user);
    const date = screen.getByLabelText('Study date');
    fireEvent.change(date, { target: { value: '2026-12-18' } });
    now = new Date(2026, 11, 17);
    await user.click(screen.getByRole('button', { name: 'Save session' }));
    expect(date).toHaveFocus();
    expect(date).toHaveAccessibleDescription('Enter a valid date from 1 January 2000 to 17 December 2026.');
  });

  it('rolls the prefilled date forward when the day changes while the app is open', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let now = new Date(2026, 11, 16, 23, 59, 59);
    const { user } = setup([], { now: () => now });
    now = new Date(2026, 11, 17, 0, 0, 2);
    await act(async () => { vi.advanceTimersByTime(2500); });
    await user.click(screen.getByRole('button', { name: 'Add session' }));
    expect(screen.getByLabelText('Study date')).toHaveValue('2026-12-17');
    vi.useRealTimers();
  });
});

// Native date inputs fire change from script; user-event cannot type partial dates in jsdom.
import { fireEvent } from '@testing-library/react';
function fireDate(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}
