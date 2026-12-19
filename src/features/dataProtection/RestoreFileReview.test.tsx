import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RestoreFileReview, type RestoreReviewDevice } from './RestoreFileReview';

const data = JSON.stringify({
  format: 'tally-backup', formatVersion: 1, appVersion: '1.2.1', exportedAt: '2026-12-19T05:00:45.000Z',
  data: { schemaVersion: 1, goalMinutes: 450, theme: 'dark', sessions: [], exams: [] },
  focus: { schemaVersion: 1, settings: null, presets: [], pendingReviews: [] },
});
const bytes = () => new TextEncoder().encode(data).buffer;
const readNow = () => Promise.resolve(bytes());
const listen = () => () => {};
const choose = () => screen.getByLabelText('Backup file');
const preview = () => screen.getByRole('region', { name: 'Restore preview' });
const counts = () => within(within(preview()).getByRole('row', { name: /Saved sessions/ })).getAllByRole('cell').map((cell) => cell.textContent);
const stale = () => expect(within(preview()).getByRole('alert')).toHaveTextContent('Your data changed');

function device(sessions: number): Extract<RestoreReviewDevice, { kind: 'verified' }> {
  return { kind: 'verified', revision: 'fictional-one', populated: true, timer: null,
    before: { sessions, exams: 0, goalMinutes: 600, theme: 'light', focusSettings: [], presets: 0, pendingReviews: 0 } };
}

function example(read: () => Promise<ArrayBuffer> = readNow) {
  const file = new File([data], 'fictional.json', { type: 'application/json' });
  Object.defineProperty(file, 'arrayBuffer', { value: read });
  return file;
}

function defer() {
  let resolve!: (value: ArrayBuffer) => void;
  const promise = new Promise<ArrayBuffer>(done => { resolve = done; });
  return { promise, resolve };
}

it('drops visible counts on read-authority replacement without rereading until explicitly requested', async () => {
  const user = userEvent.setup();
  const readOld = vi.fn(() => device(1));
  const readNew = vi.fn(() => device(3));
  const view = render(<RestoreFileReview readDevice={readOld} subscribeDeviceChange={listen} />);
  await user.upload(choose(), example());
  expect(counts()).toEqual(['1', '0']);
  view.rerender(<RestoreFileReview readDevice={readNew} subscribeDeviceChange={listen} />);
  stale();
  expect(within(preview()).queryByRole('table')).not.toBeInTheDocument();
  expect(readNew).not.toHaveBeenCalled();
  await user.click(within(preview()).getByRole('button', { name: 'Preview again' }));
  expect(readNew).toHaveBeenCalledTimes(2);
  expect(counts()).toEqual(['3', '0']);
});

it('invalidates a pending file read when the subscription authority changes and ignores its late completion', async () => {
  const user = userEvent.setup();
  const deferred = defer();
  const readFile = vi.fn(readNow).mockImplementationOnce(() => deferred.promise);
  const read = vi.fn(() => device(1));
  const view = render(<RestoreFileReview readDevice={read} subscribeDeviceChange={listen} />);
  await user.upload(choose(), example(readFile));
  expect(screen.getByRole('status')).toHaveTextContent('Checking backup file');
  const listenNew = () => () => {};
  view.rerender(<RestoreFileReview readDevice={read} subscribeDeviceChange={listenNew} />);
  stale();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  await act(async () => { deferred.resolve(bytes()); });
  stale();
  expect(read).toHaveBeenCalledTimes(1);
  await user.click(within(preview()).getByRole('button', { name: 'Preview again' }));
  expect(read).toHaveBeenCalledTimes(3);
  expect(counts()).toEqual(['1', '0']);
});

it('compares device bytes captured before awaiting the file, even when the provider mutates and returns the same object', async () => {
  const user = userEvent.setup();
  const shared = device(1);
  const read = vi.fn(() => shared);
  const deferred = defer();
  const readFile = vi.fn(readNow).mockImplementationOnce(() => deferred.promise);
  render(<RestoreFileReview readDevice={read} subscribeDeviceChange={listen} />);
  await user.upload(choose(), example(readFile));
  expect(read).toHaveBeenCalledTimes(1);
  shared.before.sessions = 9;
  await act(async () => { deferred.resolve(bytes()); });
  stale();
  expect(within(preview()).queryByRole('table')).not.toBeInTheDocument();
  await user.click(within(preview()).getByRole('button', { name: 'Preview again' }));
  expect(counts()).toEqual(['9', '0']);
});
