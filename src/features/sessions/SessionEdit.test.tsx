import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import type { ShellStorage } from '../../app/state';
import type { Session } from '../../domain/session';
import { fullDay, splitDays } from '../../../tests/fixtures/corrections';
import { sampleS } from '../../../tests/fixtures/history';

const NOW = new Date(2026, 11, 16, 12, 0);

function setup(sessions: Session[], opts: { fail?: boolean } = {}) {
  const store = { sessions, saves: 0, fail: opts.fail ?? false };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: store.sessions, goalMinutes: 600 }),
    saveTheme: () => true,
    saveGoal: () => true,
    saveSessions: (next) => {
      store.saves += 1;
      if (store.fail) return false;
      store.sessions = next;
      return true;
    },
  };
  const user = userEvent.setup();
  location.hash = '#/history';
  render(<App storage={storage} now={() => NOW} />);
  return { store, user };
}

type User = ReturnType<typeof userEvent.setup>;
const editButton = (subject: string) => screen.getByRole('button', { name: new RegExp(`^Edit ${subject}\\b`) });
const moreButton = (subject: string) => screen.getByRole('button', { name: new RegExp(`^More actions for ${subject}\\b`) });
const openEdit = async (user: User, subject = 'Maths') => {
  await user.click(editButton(subject));
  return screen.findByRole('dialog', { name: 'Edit session' });
};
const openDelete = async (user: User, subject = 'Maths') => {
  await user.click(moreButton(subject));
  await user.click(screen.getByRole('button', { name: 'Delete session' }));
  return screen.findByRole('dialog', { name: 'Delete this session?' });
};
const setMinutes = async (user: User, value: string) => {
  const field = screen.getByLabelText('Minutes studied');
  await user.clear(field);
  await user.type(field, value);
};

beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
afterEach(() => {
  vi.unstubAllGlobals();
  location.hash = '';
});

describe('edit (4.4 A)', () => {
  it('F3-01: opens the form prefilled and saves a changed duration to the same record', async () => {
    const { user, store } = setup([sampleS[0]!]);
    const dialog = await openEdit(user);
    expect(within(dialog).getByLabelText('Subject')).toHaveFocus();
    expect(within(dialog).getByLabelText('Subject')).toHaveValue('Maths');
    expect(screen.getByLabelText('Topic (optional)')).toHaveValue('Algebra');
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('60');
    expect(screen.getByLabelText('Study date')).toHaveValue('2026-12-16');
    expect(screen.getByRole('radio', { name: '4' })).toBeChecked();
    await setMinutes(user, '90');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(store.sessions).toEqual([{ ...sampleS[0]!, minutes: 90 }]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Session updated · Maths · 1 h 30 min');
    expect(editButton('Maths')).toHaveFocus();
  });

  it('F2-06: keeps id and createdAt, so an edited session keeps its place in the day', async () => {
    const early = { ...sampleS[0]!, id: 'e0000000-0000-4000-8000-000000000001', createdAt: new Date(2026, 11, 16, 9).getTime() };
    const late = { ...sampleS[0]!, id: 'e0000000-0000-4000-8000-000000000002', subject: 'English', createdAt: new Date(2026, 11, 16, 11).getTime() };
    const { user, store } = setup([early, late]);
    await openEdit(user);
    await user.click(screen.getByRole('radio', { name: '2' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions.find((s) => s.id === early.id)).toEqual({ ...early, confidence: 2 });
    const rows = screen.getAllByRole('listitem').map((li) => li.querySelector('.history-subject')?.textContent);
    expect(rows).toEqual(['English', 'Maths']);
  });

  it('F3-02: changing the subject moves the minutes to the new subject', async () => {
    const { user, store } = setup([sampleS[0]!]);
    const dialog = await openEdit(user);
    await user.clear(within(dialog).getByLabelText('Subject'));
    await user.type(within(dialog).getByLabelText('Subject'), 'Science');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions.map((s) => [s.subject, s.minutes])).toEqual([['Science', 60]]);
  });

  it('clearing the topic removes it instead of storing an empty string', async () => {
    const { user, store } = setup([sampleS[0]!]);
    await openEdit(user);
    await user.clear(screen.getByLabelText('Topic (optional)'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions[0]).not.toHaveProperty('topic');
  });

  it('F3-03: moving the date out of the window drops the weekly projection but keeps the record', async () => {
    const { user, store } = setup([sampleS[0]!]);
    await openEdit(user);
    expect(screen.getByText(/After saving · 1 h · 10%/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Study date'));
    await user.type(screen.getByLabelText('Study date'), '2026-12-09');
    expect(screen.queryByText(/After saving/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions).toEqual([{ ...sampleS[0]!, studyDate: '2026-12-09' }]);
  });

  it('F3-04: rejects 441 on a day that already holds 1,000 elsewhere and keeps the original', async () => {
    const { user, store } = setup(fullDay);
    await openEdit(user, 'Science');
    await setMinutes(user, '441');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText(/Total study time for this date cannot exceed 1,440 minutes/)).toBeInTheDocument();
    expect(screen.getByLabelText('Minutes studied')).toHaveFocus();
    expect(store.saves).toBe(0);
    expect(store.sessions).toEqual(fullDay);
  });

  it('F3-05: saving an unchanged 440 on a full day is accepted (original excluded from the total)', async () => {
    const { user, store } = setup(fullDay);
    await openEdit(user, 'Science');
    await user.click(screen.getByRole('radio', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions.find((s) => s.id === fullDay[1]!.id)).toEqual({ ...fullDay[1]!, confidence: 4 });
  });

  it('F3-07: moving 440 from yesterday onto a 1,000-minute day fills it to exactly 1,440', async () => {
    const { user, store } = setup(splitDays);
    await openEdit(user, 'Science');
    await user.clear(screen.getByLabelText('Study date'));
    await user.type(screen.getByLabelText('Study date'), '2026-12-16');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions.map((s) => [s.studyDate, s.minutes])).toEqual([['2026-12-16', 1000], ['2026-12-16', 440]]);
  });

  it('F3-16: rejects a negative duration and leaves the original unchanged', async () => {
    const { user, store } = setup([sampleS[0]!]);
    await openEdit(user);
    await setMinutes(user, '-30');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Enter a whole number from 1 to 1,440 minutes.')).toBeInTheDocument();
    expect(store.saves).toBe(0);
    expect(store.sessions).toEqual([sampleS[0]]);
  });

  it('SEC-05: an edited subject containing markup stays literal text', async () => {
    const { user, store } = setup([sampleS[0]!]);
    const dialog = await openEdit(user);
    await user.clear(within(dialog).getByLabelText('Subject'));
    await user.type(within(dialog).getByLabelText('Subject'), '<b>Maths</b>');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions[0]!.subject).toBe('<b>Maths</b>');
    expect(screen.getByText('<b>Maths</b>', { selector: '.history-subject' })).toBeInTheDocument();
    expect(document.querySelector('main b')).toBeNull();
  });

  it('ST-06: a failed save keeps the form and the original, and a retry succeeds', async () => {
    const { user, store } = setup([sampleS[0]!], { fail: true });
    await openEdit(user);
    await setMinutes(user, '90');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('90');
    expect(store.sessions).toEqual([sampleS[0]]);
    store.fail = false;
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.sessions[0]!.minutes).toBe(90);
  });

  it('UX-18: pristine close needs no prompt, a changed form asks first, and restoring the value is pristine again', async () => {
    const { user, store } = setup([sampleS[0]!]);
    await openEdit(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(editButton('Maths')).toHaveFocus();

    await openEdit(user);
    await setMinutes(user, '90');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('dialog', { name: 'Discard changes?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('90');
    await setMinutes(user, '60');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await openEdit(user);
    await setMinutes(user, '90');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.saves).toBe(0);
    expect(store.sessions).toEqual([sampleS[0]]);
  });
});

describe('delete (4.4 A)', () => {
  it('opens a labelled More actions dialog with Edit, Delete and Cancel, and Escape restores focus', async () => {
    const { user } = setup([sampleS[0]!]);
    await user.click(moreButton('Maths'));
    const dialog = screen.getByRole('dialog', { name: /Maths · Algebra · 16 Dec 2026 · 1 h/ });
    expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Edit session', 'Delete session', 'Cancel']);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(moreButton('Maths')).toHaveFocus();
  });

  it('More actions → Edit session opens the same edit form', async () => {
    const { user } = setup([sampleS[0]!]);
    await user.click(moreButton('Maths'));
    await user.click(screen.getByRole('button', { name: 'Edit session' }));
    expect(await screen.findByRole('dialog', { name: 'Edit session' })).toBeInTheDocument();
    expect(screen.getByLabelText('Minutes studied')).toHaveValue('60');
  });

  it('shows the saved details and before/after daily totals, with focus on Keep', async () => {
    const { user } = setup([
      { ...sampleS[0]!, minutes: 45 },
      { ...sampleS[0]!, id: 'f0000000-0000-4000-8000-000000000001', subject: 'English', minutes: 30, createdAt: 1 },
    ]);
    const dialog = await openDelete(user);
    expect(within(dialog).getByText('Maths')).toBeInTheDocument();
    expect(within(dialog).getByText('Algebra')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('16 Dec 2026');
    expect(dialog).toHaveTextContent('45 min');
    expect(dialog).toHaveTextContent('1 h 15 min before, 30 min after');
    expect(screen.getByRole('button', { name: 'Keep session' })).toHaveFocus();
  });

  it('F3-08: cancelling keeps the record and returns focus to More actions', async () => {
    const { user, store } = setup([{ ...sampleS[0]!, minutes: 45 }]);
    await openDelete(user);
    await user.click(screen.getByRole('button', { name: 'Keep session' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.sessions).toHaveLength(1);
    expect(screen.getAllByText('45 min').length).toBeGreaterThan(0);
    expect(moreButton('Maths')).toHaveFocus();
  });

  it('Escape on the confirmation cancels without deleting', async () => {
    const { user, store } = setup([sampleS[0]!]);
    await openDelete(user);
    await user.keyboard('{Escape}');
    expect(store.saves).toBe(0);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('F3-09: deleting one of two records removes it, announces it and focuses the next survivor', async () => {
    const maths = { ...sampleS[0]!, minutes: 45 };
    const science = { ...sampleS[2]!, studyDate: '2026-12-16', createdAt: 1, minutes: 30 };
    const { user, store } = setup([maths, science]);
    await openDelete(user);
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(store.sessions).toEqual([science]);
    expect(screen.getByRole('status')).toHaveTextContent('Session deleted · Maths · 45 min');
    expect(screen.queryByText('Maths')).toBeNull();
    expect(editButton('Science')).toHaveFocus();
    expect(screen.getByText('30 min', { selector: '.history-total' })).toBeInTheDocument();
  });

  it('F3-10: deleting the only record shows the empty state and removes the empty day group', async () => {
    const { user, store } = setup([{ ...sampleS[2]!, minutes: 30 }]);
    await openDelete(user, 'Science');
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(store.sessions).toEqual([]);
    expect(screen.getByRole('heading', { name: 'No sessions yet' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Dec 2026/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add your first session' })).toHaveFocus();
  });

  it('ST-06: a failed delete keeps the record, shows the failure and stays open', async () => {
    const { user, store } = setup([{ ...sampleS[0]!, minutes: 45 }], { fail: true });
    await openDelete(user);
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be deleted');
    expect(screen.getByRole('dialog', { name: 'Delete this session?' })).toBeInTheDocument();
    expect(store.sessions).toHaveLength(1);
    store.fail = false;
    await user.click(screen.getByRole('button', { name: 'Delete session' }));
    expect(store.sessions).toEqual([]);
  });
});
