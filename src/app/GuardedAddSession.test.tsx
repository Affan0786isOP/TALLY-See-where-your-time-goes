import { act, fireEvent, render, within, type RenderResult } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { ComponentProps, ReactNode } from 'react';
import { hasConflict, type Session } from '../domain/session';
import { App } from './App';
import type { ShellStorage } from './state';

type GuardedAdd = NonNullable<ComponentProps<typeof App>['guardedAddSession']>;
type Outcome = Awaited<ReturnType<GuardedAdd>>;

const TODAY = '2026-12-16';
const now = () => new Date(2026, 11, 16, 12, 0);
const existing = (minutes = 1439): Session => ({
  id: '9a46ca89-9fd4-403f-8827-266e3b9a67fd',
  createdAt: 1, studyDate: TODAY, subject: 'Original studies', minutes, confidence: 4,
});
const descriptor = (store: { records: Session[] }): ShellStorage => ({
  load: () => ({ theme: 'system', notice: null, goalMinutes: 600, sessions: [...store.records] }),
  saveTheme: vi.fn(() => true),
  saveGoal: vi.fn(() => true),
  saveSessions: vi.fn(() => false),
});

function controlledAdd() {
  const pending: Array<{ intent: Readonly<Session>; resolve: (result: Outcome) => void; reject: (error: Error) => void }> = [];
  const writer = vi.fn<GuardedAdd>((intent) => new Promise((resolve, reject) => {
    pending.push({ intent, resolve, reject });
  }));
  return { writer, pending };
}

function scope(view: RenderResult) {
  return within(view.container);
}

function renderIsolated(element: ReactNode) {
  // Both Apps share only the fake authority. Separate identifier scopes keep
  // one editor's label association independent of the other, like real tabs.
  const host = document.createElement('div');
  host.dataset.guardedQaHost = '';
  document.body.append(host);
  const container = document.createElement('div');
  host.attachShadow({ mode: 'open' }).append(container);
  return render(element, { container, baseElement: container });
}

function editor(view: RenderResult) {
  return within(scope(view).getByRole('dialog', { name: 'Add session' }));
}

function submit(view: RenderResult) {
  fireEvent.submit((editor(view).getByRole('button', { name: 'Save session' }) as HTMLButtonElement).form!);
}

function fill(view: RenderResult, subject: string, minutes = '1') {
  fireEvent.click(scope(view).getByRole('button', { name: 'Add session' }));
  fireEvent.change(editor(view).getByLabelText('Subject'), { target: { value: subject } });
  fireEvent.change(editor(view).getByLabelText('Minutes studied'), { target: { value: minutes } });
  fireEvent.click(editor(view).getByRole('radio', { name: '4' }));
}

beforeEach(() => {
  vi.stubGlobal('isSecureContext', true);
  location.hash = '#/dashboard';
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.querySelectorAll('[data-guarded-qa-host]').forEach(host => host.remove());
  location.hash = '';
});

it('two App roots with a fake shared authority submit equal near-cap intents; only one acknowledges', async () => {
  const store = { records: [existing()] };
  const firstStorage = descriptor(store);
  const secondStorage = descriptor(store);
  const authority = controlledAdd();
  const first = renderIsolated(<App storage={firstStorage} now={now} guardedAddSession={authority.writer} />);
  const second = renderIsolated(<App storage={secondStorage} now={now} guardedAddSession={authority.writer} />);

  fill(first, 'First near cap');
  fill(second, '  Second near cap  ');
  submit(first);
  submit(second);
  submit(second); // same pending editor must not start another operation
  expect(authority.writer).toHaveBeenCalledTimes(2);
  expect(authority.writer.mock.calls.every(([argument]) => !Array.isArray(argument))).toBe(true);
  expect(authority.pending.map(({ intent }) => [intent.subject, intent.minutes, intent.studyDate]))
    .toEqual([['First near cap', 1, TODAY], ['Second near cap', 1, TODAY]]);
  expect(Object.isFrozen(authority.pending[0]!.intent)).toBe(true);
  expect(scope(first).getByText('Saving session…')).toBeInTheDocument();
  expect(scope(second).getByText('Saving session…')).toBeInTheDocument();
  expect(scope(first).queryByText(/Session saved ·/)).not.toBeInTheDocument();
  expect(scope(second).queryByText(/Session saved ·/)).not.toBeInTheDocument();

  // This fake authority serializes two decisions against its latest records.
  await act(async () => {
    for (const request of authority.pending) {
      const proposed = [...store.records, request.intent];
      if (hasConflict(proposed)) request.resolve({ status: 'refused' });
      else {
        store.records = proposed;
        request.resolve({ status: 'committed', sessions: proposed });
      }
    }
  });
  expect(store.records.map(row => row.subject)).toEqual(['Original studies', 'First near cap']);
  expect(store.records.reduce((a, b) => a + b.minutes, 0)).toBe(1440);
  expect(scope(first).queryByRole('dialog')).not.toBeInTheDocument();
  expect(scope(first).getByText('Session saved · First near cap · 1 min')).toBeInTheDocument();
  expect(editor(second).getByRole('alert')).toHaveTextContent('could not be saved');
  expect(editor(second).getByLabelText('Subject')).toHaveValue('  Second near cap  ');
  expect(editor(second).getByLabelText('Minutes studied')).toHaveValue('1');
  expect(editor(second).getByRole('radio', { name: '4' })).toBeChecked();
  expect(scope(second).queryByText(/Session saved ·/)).not.toBeInTheDocument();
  expect(firstStorage.saveSessions).not.toHaveBeenCalled();
  expect(secondStorage.saveSessions).not.toHaveBeenCalled();
});

it('publishes the whole committed snapshot, including a concurrently added row not visible at submit time', async () => {
  const store = { records: [existing(20)] };
  const storage = descriptor(store);
  const authority = controlledAdd();
  const view = render(<App storage={storage} now={now} guardedAddSession={authority.writer} />);
  fill(view, 'New history row', '30');
  submit(view);

  const alsoCommitted = {
    ...existing(10), id: 'dbe2892f-6dc9-4d2d-a9fc-04838533df9a', subject: 'Other committed row',
  };
  const request = authority.pending[0]!;
  store.records = [...store.records, alsoCommitted, request.intent];
  await act(async () => { request.resolve({ status: 'committed', sessions: store.records }); });
  expect(scope(view).getByText('Session saved · New history row · 30 min')).toBeInTheDocument();
  expect(scope(view).getByRole('progressbar', { name: 'Weekly goal progress' })).toHaveAttribute('aria-valuenow', '60');
  expect(storage.saveSessions).not.toHaveBeenCalled();
});

it('does not confirm an invalid purported commit, close the draft, retry it, or fall back to default writes', async () => {
  const store = { records: [existing(20)] };
  const storage = descriptor(store);
  const authority = controlledAdd();
  const view = render(<App storage={storage} now={now} guardedAddSession={authority.writer} />);
  fill(view, 'Still in form');
  submit(view);
  const request = authority.pending[0]!;
  // The authority omitted a known record. “Committed” is not sufficient proof for the form.
  await act(async () => { request.resolve({ status: 'committed', sessions: [request.intent] }); });
  expect(editor(view).getByRole('alert')).toHaveTextContent('Tally could not confirm the save');
  expect(editor(view).getByLabelText('Subject')).toHaveValue('Still in form');
  expect(scope(view).queryByText(/Session saved ·/)).not.toBeInTheDocument();

  submit(view);
  expect(authority.writer).toHaveBeenCalledTimes(1);
  expect(storage.saveSessions).not.toHaveBeenCalled();
});

it('an adapter rebind invalidates the pending editor outcome and cannot switch that draft to a default writer', async () => {
  const store = { records: [] as Session[] };
  const firstStorage = descriptor(store);
  const replacementStorage = descriptor(store);
  const authority = controlledAdd();
  const view = render(<App storage={firstStorage} now={now} guardedAddSession={authority.writer} />);
  fill(view, 'Draft on old authority');
  submit(view);
  view.rerender(<App storage={replacementStorage} now={now} />);
  const request = authority.pending[0]!;
  await act(async () => { request.resolve({ status: 'committed', sessions: [request.intent] }); });
  expect(editor(view).getByRole('alert')).toHaveTextContent('Tally could not confirm the save');
  expect(editor(view).getByLabelText('Subject')).toHaveValue('Draft on old authority');
  expect(scope(view).queryByText(/Session saved ·/)).not.toBeInTheDocument();

  submit(view);
  expect(authority.writer).toHaveBeenCalledTimes(1);
  expect(replacementStorage.saveSessions).not.toHaveBeenCalled();
});

it('late completion after the old App unmounts does not close or acknowledge in a newer editor', async () => {
  const store = { records: [] as Session[] };
  const previousStorage = descriptor(store);
  const authority = controlledAdd();
  const old = render(<App storage={previousStorage} now={now} guardedAddSession={authority.writer} />);
  fill(old, 'Old pending draft');
  submit(old);
  old.unmount();

  const newerStorage = descriptor(store);
  const newView = render(<App storage={newerStorage} now={now} guardedAddSession={authority.writer} />);
  fill(newView, 'Replacement draft');
  const request = authority.pending[0]!;
  await act(async () => { request.resolve({ status: 'committed', sessions: [request.intent] }); });
  expect(editor(newView).getByLabelText('Subject')).toHaveValue('Replacement draft');
  expect(scope(newView).queryByText(/Session saved ·/)).not.toBeInTheDocument();
  expect(previousStorage.saveSessions).not.toHaveBeenCalled();
  expect(newerStorage.saveSessions).not.toHaveBeenCalled();
});

it('rejects a change of authority before the first submit instead of sending the old draft to a new adapter', async () => {
  const store = { records: [] as Session[] };
  const storage = descriptor(store);
  const first = controlledAdd();
  const second = controlledAdd();
  const user = userEvent.setup();
  const view = render(<App storage={storage} now={now} guardedAddSession={first.writer} />);
  fill(view, 'Pre-rebind draft');
  view.rerender(<App storage={storage} now={now} guardedAddSession={second.writer} />);
  await user.click(editor(view).getByRole('button', { name: 'Save session' }));
  expect(editor(view).getByRole('alert')).toHaveTextContent('Tally could not confirm the save');
  expect(editor(view).getByLabelText('Subject')).toHaveValue('Pre-rebind draft');
  expect(first.writer).not.toHaveBeenCalled();
  expect(second.writer).not.toHaveBeenCalled();
  expect(storage.saveSessions).not.toHaveBeenCalled();
});
