import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { expect, it, vi } from 'vitest';
import type { Entry } from '../../domain/entry';
import { SessionForm } from './SessionForm';

const today = '2026-12-16';

function deferred() {
  let resolve!: (ok: boolean) => void;
  let reject!: (failure: Error) => void;
  const promise = new Promise<boolean>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

const base = {
  sessions: [], goalMinutes: 600, today, refreshToday: () => today,
  paused: false, onDirtyChange: vi.fn(), onCancel: vi.fn(),
};

const dialog = () => screen.getByRole('dialog', { name: 'Add session' });
const subject = () => within(dialog()).getByLabelText('Subject');
const topic = () => within(dialog()).getByLabelText('Topic (optional)');
const duration = () => within(dialog()).getByLabelText('Minutes studied');
const studyDate = () => within(dialog()).getByLabelText('Study date');
const confidence = () => within(dialog()).getByRole('radio', { name: '4' });
const submit = () => within(dialog()).getByRole('button', { name: 'Save session' });
const form = () => (submit() as HTMLButtonElement).form!;
const cancel = () => within(dialog()).getByRole('button', { name: 'Cancel' });

function fillDraft() {
  fireEvent.change(subject(), { target: { value: '  Biology  ' } });
  fireEvent.change(topic(), { target: { value: '  Light responses  ' } });
  fireEvent.change(duration(), { target: { value: '030' } });
  fireEvent.change(studyDate(), { target: { value: '2026-12-15' } });
  fireEvent.click(confidence());
}

function expectDraft() {
  expect(subject()).toHaveValue('  Biology  ');
  expect(topic()).toHaveValue('  Light responses  ');
  expect(duration()).toHaveValue('030');
  expect(studyDate()).toHaveValue('2026-12-15');
  expect(confidence()).toBeChecked();
}

it('shows a busy state while the focused Save control remains in place; reports success only on the confirmed result', async () => {
  const operation = deferred();
  const onSave = vi.fn(() => operation.promise);
  const user = userEvent.setup();
  function Shell() {
    const [open, setOpen] = useState(true);
    return open
      ? <SessionForm {...base} onSave={async () => {
        const saved = await onSave();
        if (saved) setOpen(false);
        return saved;
      }} />
      : <p role="status">Session saved</p>;
  }
  render(<StrictMode><Shell /></StrictMode>);
  fillDraft();
  await user.click(submit());
  expect(submit()).toHaveFocus();
  expect(submit()).toHaveAttribute('aria-disabled', 'true');
  expect(form()).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByText('Saving session…')).toBeVisible();
  expect(screen.queryByText('Session saved')).not.toBeInTheDocument();
  expect(onSave).toHaveBeenCalledTimes(1);

  await act(async () => { operation.resolve(true); });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Session saved');
});

it('keeps the exact draft and rejects mouse, Escape, click-away and repeated Enter while pending', async () => {
  const operation = deferred();
  const onSave = vi.fn<(entry: Entry) => Promise<boolean>>(() => operation.promise);
  const onCancel = vi.fn();
  const onDirtyChange = vi.fn();
  const user = userEvent.setup();
  render(<SessionForm {...base} onSave={onSave} onCancel={onCancel} onDirtyChange={onDirtyChange} />);
  fillDraft();
  subject().focus();
  await user.keyboard('{Enter}{Enter}');
  expect(onSave).toHaveBeenCalledExactlyOnceWith({
    subject: 'Biology', topic: 'Light responses', minutes: 30, studyDate: '2026-12-15', confidence: 4,
  });
  fireEvent.submit(form());
  await user.click(cancel());
  await user.keyboard('{Escape}');
  fireEvent.mouseDown(dialog().parentElement!);
  expect(onCancel).not.toHaveBeenCalled();
  await user.type(topic(), ' should not edit');
  expect(topic()).toHaveAttribute('readonly');
  expectDraft();

  await act(async () => { operation.resolve(false); });
  expect(form()).not.toHaveAttribute('aria-busy');
  expect(submit()).not.toHaveAttribute('aria-disabled');
  expect(screen.getByRole('alert')).toHaveTextContent('Your session could not be saved');
  expect(screen.queryByText('Saving session…')).not.toBeInTheDocument();
  expectDraft();
  expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  await user.keyboard('{Escape}');
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it('latches before a synchronous re-entrant submit and retains existing immediate false behavior', () => {
  const onSave = vi.fn(() => {
    fireEvent.submit(form());
    return false;
  });
  render(<SessionForm {...base} onSave={onSave} />);
  fillDraft();
  fireEvent.submit(form());
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveTextContent('Your session could not be saved');
  expect(form()).not.toHaveAttribute('aria-busy');
  expectDraft();
});

it('a bounded caller deadline rejects as unconfirmed, keeping the draft and restoring Cancel', async () => {
  vi.useFakeTimers();
  try {
    const onCancel = vi.fn();
    const onSave = vi.fn(() => new Promise<boolean>((_resolve, reject) => {
      setTimeout(() => reject(new Error('The result could not be verified by the caller.')), 1_000);
    }));
    render(<SessionForm {...base} onSave={onSave} onCancel={onCancel} />);
    fillDraft();
    fireEvent.submit(form());
    expect(screen.getByText('Saving session…')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();

    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(screen.getByRole('alert')).toHaveTextContent('Tally could not confirm the save');
    expect(onSave).toHaveBeenCalledTimes(1);
    expectDraft();
    fireEvent.click(cancel());
    expect(onCancel).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});

it('does not project a late rejection into a different editor after unmount', async () => {
  const operation = deferred();
  const removed = render(<SessionForm {...base} onSave={() => operation.promise} />);
  fillDraft();
  fireEvent.submit(form());
  removed.unmount();
  const other = vi.fn(() => false);
  render(<SessionForm {...base} onSave={other} />);
  expect(subject()).toHaveFocus();
  expect(subject()).toHaveValue('');

  await act(async () => { operation.reject(new Error('Previous attempt rejected after unmount.')); });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByText('Saving session…')).not.toBeInTheDocument();
  expect(subject()).toHaveFocus();
  expect(subject()).toHaveValue('');
  expect(other).not.toHaveBeenCalled();
});
