import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import type { ShellStorage } from '../../app/state';
import type { Exam } from '../../domain/exam';

const NOW = () => new Date(2026, 11, 16, 12, 0);
const A: Exam = { id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Maths', examDate: '2026-12-20' };
const B: Exam = { id: '4fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Viva', subject: '', examDate: '2026-12-22' };

function setup(exams: Exam[] = [], opts: { fail?: boolean } = {}) {
  const store = { exams, saves: 0 };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: [], goalMinutes: 600, exams: store.exams, hasStudyToolsData: store.exams.length > 0 }),
    saveTheme: () => true,
    saveGoal: () => true,
    saveSessions: () => true,
    saveExams: (next) => {
      store.saves += 1;
      if (opts.fail) return false;
      store.exams = next;
      return true;
    },
  };
  location.hash = '#/study-tools';
  const user = userEvent.setup();
  render(<App storage={storage} now={NOW} />);
  return { store, user };
}
type User = ReturnType<typeof userEvent.setup>;

const addButton = () => screen.getByRole('button', { name: 'Add exam' });
const openAdd = async (user: User) => { await user.click(addButton()); return screen.findByRole('dialog', { name: 'Add exam' }); };
const openEdit = async (user: User, name = A.name) => {
  await user.click(screen.getByRole('button', { name: `Edit ${name}` }));
  return screen.findByRole('dialog', { name: 'Edit exam' });
};
const discard = (title: string) => screen.getByRole('dialog', { name: title });
const inertBehind = () => ['banner', 'navigation', 'main'].map((role) => screen.getByRole(role, { hidden: true }));

beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('exam editor leaving rules (UX-18a, 2.5)', () => {
  it('a pristine or restored add form closes at once without asking', async () => {
    const { user } = setup();
    await openAdd(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(addButton()).toHaveFocus();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'x');
    await user.clear(screen.getByLabelText('Exam name'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(addButton()).toHaveFocus();
  });

  it('a typed add draft asks before Cancel, Escape and backdrop; keep editing retains it', async () => {
    const { user } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    for (const leave of [
      () => user.click(screen.getByRole('button', { name: 'Cancel' })),
      () => user.keyboard('{Escape}'),
      () => user.pointer({ keys: '[MouseLeft]', target: document.querySelector('.modal-backdrop')! }),
    ]) {
      await leave();
      await user.click(within(discard('Discard this exam?')).getByRole('button', { name: 'Keep editing' }));
      expect(screen.getByLabelText('Exam name')).toHaveValue('Midterm');
      // Focus returns to whatever opened the question, still inside the exam dialog.
      expect(screen.getByRole('dialog', { name: 'Add exam' })).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it('discarding a typed add draft closes it and returns focus to Add exam', async () => {
    const { user, store } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(within(discard('Discard this exam?')).getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(addButton()).toHaveFocus();
    expect(store.saves).toBe(0);
  });

  it('an edited exam asks with the changes wording and discards back to the Edit button', async () => {
    const { user } = setup([A]);
    await openEdit(user);
    await user.type(screen.getByLabelText('Subject (optional)'), ' II');
    await user.keyboard('{Escape}');
    const ask = discard('Discard changes?');
    expect(ask).toHaveTextContent('Your changes have not been saved.');
    await user.click(within(ask).getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Edit ${A.name}` })).toHaveFocus();
    expect(screen.getByText(/Maths/)).toBeInTheDocument();
  });

  it('an unchanged edit form closes at once', async () => {
    const { user } = setup([A]);
    await openEdit(user);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dirty hash navigation is held until the user discards, then resumes', async () => {
    const { user } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    location.hash = '#/history';
    const ask = await screen.findByRole('dialog', { name: 'Discard this exam?' });
    await waitFor(() => expect(location.hash).toBe('#/study-tools'));
    await user.click(within(ask).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText('Exam name')).toHaveValue('Midterm');
    location.hash = '#/history';
    const again = await screen.findByRole('dialog', { name: 'Discard this exam?' });
    await waitFor(() => expect(location.hash).toBe('#/study-tools'));
    await user.click(within(again).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(location.hash).toBe('#/history'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
  });

  it('a pristine exam form closes when the route changes, and the page is usable again', () => {
    setup();
    act(() => { addButton().click(); });
    act(() => {
      location.hash = '#/history';
      dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument();
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
  });

  it('confirming a held exit that stays on Study tools still closes the form', async () => {
    const { user } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    location.hash = '#study-tools';
    const ask = await screen.findByRole('dialog', { name: 'Discard this exam?' });
    await user.click(within(ask).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
  });

  it('a successful save never asks to discard and returns focus', async () => {
    const { user, store } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    await user.type(document.querySelector('input[type=date]')!, '2026-12-20');
    await user.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.exams).toEqual([expect.objectContaining({ name: 'Midterm' })]);
    expect(addButton()).toHaveFocus();
    // The saved draft is not dirty any more: navigating away is immediate.
    location.hash = '#/history';
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('exam dialogs lock the page behind them', () => {
  it('makes header, tabs and page inert while the form is open and frees them afterwards', async () => {
    const { user } = setup();
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
    await openAdd(user);
    inertBehind().forEach((el) => expect(el).toHaveAttribute('inert'));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
  });

  it('locks while the delete confirmation is open; Keep exam restores focus to Delete', async () => {
    const { user } = setup([A]);
    const del = screen.getByRole('button', { name: `Delete ${A.name}` });
    await user.click(del);
    const dialog = screen.getByRole('dialog', { name: 'Delete this exam?' });
    inertBehind().forEach((el) => expect(el).toHaveAttribute('inert'));
    await user.click(within(dialog).getByRole('button', { name: 'Keep exam' }));
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
    expect(del).toHaveFocus();
  });

  it('after deleting, focus moves to the next surviving exam, then the previous, then Add exam', async () => {
    const { user, store } = setup([A, B]);
    const confirm = async (name: string) => {
      await user.click(screen.getByRole('button', { name: `Delete ${name}` }));
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete exam' }));
    };
    await confirm(A.name);
    expect(store.exams).toEqual([B]);
    expect(screen.getByText('Exam deleted.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Edit ${B.name}` })).toHaveFocus();
    inertBehind().forEach((el) => expect(el).not.toHaveAttribute('inert'));
    await confirm(B.name);
    expect(store.exams).toEqual([]);
    expect(addButton()).toHaveFocus();
  });

  it('a failed delete keeps the dialog, the exam and the lock, and says so', async () => {
    const { user, store } = setup([A], { fail: true });
    await user.click(screen.getByRole('button', { name: `Delete ${A.name}` }));
    await user.click(screen.getByRole('button', { name: 'Delete exam' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be deleted');
    expect(store.exams).toEqual([A]);
    inertBehind().forEach((el) => expect(el).toHaveAttribute('inert'));
  });
});

describe('new exam ids need a secure context', () => {
  it.each([
    ['an insecure context', () => vi.stubGlobal('isSecureContext', false)],
    ['no randomUUID', () => vi.stubGlobal('crypto', {})],
  ])('fails honestly and keeps the draft with %s', async (_l, break_) => {
    const { user, store } = setup();
    await openAdd(user);
    await user.type(screen.getByLabelText('Exam name'), 'Midterm');
    await user.type(document.querySelector('input[type=date]')!, '2026-12-20');
    break_();
    await user.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(screen.getByLabelText('Exam name')).toHaveValue('Midterm');
    expect(store.saves).toBe(0);
    expect(store.exams).toEqual([]);
  });

  it('still edits an existing exam, which needs no new id', async () => {
    vi.stubGlobal('isSecureContext', false);
    const { user, store } = setup([A]);
    await openEdit(user);
    await user.type(screen.getByLabelText('Subject (optional)'), ' II');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(store.exams).toEqual([{ ...A, subject: 'Maths II' }]);
  });
});
