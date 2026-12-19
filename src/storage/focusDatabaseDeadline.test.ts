import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFocusDatabase } from './focusDatabase';

const isNumber = (value: unknown): value is number => typeof value === 'number';
const deadlines = { openMs: 30, transactionMs: 40 };

function fixture() {
  const read = { result: undefined as number | undefined, onsuccess: () => {} };
  const store = { get: vi.fn(() => read), put: vi.fn() };
  const tx = {
    oncomplete: () => {}, onabort: () => {}, objectStore: vi.fn(() => store), abort: vi.fn(),
  };
  const upgrade = { abort: vi.fn() };
  const result = { close: vi.fn(), transaction: vi.fn(() => tx), createObjectStore: vi.fn() };
  const request = {
    result, transaction: upgrade,
    onblocked: () => {}, onerror: () => {}, onupgradeneeded: () => {}, onsuccess: () => {},
  };
  const factory = { open: vi.fn(() => request) } as unknown as IDBFactory;
  return { factory, request, result, read, store, tx, upgrade };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it('releases a stalled open and rejects late upgrade or late connection without entering a transaction', async () => {
  const f = fixture();
  const pending = createFocusDatabase(f.factory, isNumber, deadlines).read();
  await vi.advanceTimersByTimeAsync(30);
  await expect(pending).resolves.toEqual({ status: 'storage-unavailable' });
  f.request.onupgradeneeded();
  f.request.onsuccess();
  expect(f.upgrade.abort).toHaveBeenCalledOnce();
  expect(f.result.createObjectStore).not.toHaveBeenCalled();
  expect(f.result.transaction).not.toHaveBeenCalled();
  expect(f.result.close).toHaveBeenCalledOnce();
});

it('attempts to abort an upgrade already outstanding at the open deadline', async () => {
  const f = fixture();
  const pending = createFocusDatabase(f.factory, isNumber, deadlines).read();
  f.request.onupgradeneeded();
  expect(f.result.createObjectStore).toHaveBeenCalledWith('focus');
  await vi.advanceTimersByTimeAsync(30);
  await expect(pending).resolves.toEqual({ status: 'storage-unavailable' });
  expect(f.upgrade.abort).toHaveBeenCalledOnce();
});

it('ignores a read delivered after its transaction deadline', async () => {
  const f = fixture();
  const pending = createFocusDatabase(f.factory, isNumber, deadlines).read();
  f.request.onsuccess();
  await vi.advanceTimersByTimeAsync(40);
  await expect(pending).resolves.toEqual({ status: 'read-timeout' });
  f.read.onsuccess();
  f.tx.oncomplete();
  expect(f.tx.abort).toHaveBeenCalledOnce();
  expect(f.result.close).toHaveBeenCalledOnce();
});

it('does not run a timed-out write decision when its queued read arrives late', async () => {
  const f = fixture();
  const decide = vi.fn(() => ({ kind: 'put', next: 2, result: true } as const));
  const pending = createFocusDatabase(f.factory, isNumber, deadlines).transact(decide);
  f.request.onsuccess();
  await vi.advanceTimersByTimeAsync(40);
  await expect(pending).resolves.toEqual({ status: 'write-unconfirmed' });
  f.read.onsuccess();
  expect(decide).not.toHaveBeenCalled();
  expect(f.store.put).not.toHaveBeenCalled();
});

it('never reports commit when a put was requested but commit acknowledgement missed its deadline', async () => {
  const f = fixture();
  const pending = createFocusDatabase(f.factory, isNumber, deadlines)
    .transact(() => ({ kind: 'put', next: 7, result: true }));
  f.request.onsuccess();
  await vi.advanceTimersByTimeAsync(5);
  f.read.onsuccess();
  expect(f.store.put).toHaveBeenCalledExactlyOnceWith(7, 'current');
  f.tx.abort.mockImplementation(() => { throw new Error('Too late to abort'); });
  await vi.advanceTimersByTimeAsync(40);
  await expect(pending).resolves.toEqual({ status: 'write-unconfirmed' });
  f.tx.oncomplete();
  expect(f.result.close).toHaveBeenCalledOnce();
  expect(f.store.put).toHaveBeenCalledTimes(1);
});

it('preserves genuine commit acknowledgement before the deadline', async () => {
  const f = fixture();
  const pending = createFocusDatabase(f.factory, isNumber, deadlines)
    .transact(() => ({ kind: 'put', next: 7, result: true }));
  f.request.onsuccess();
  await vi.advanceTimersByTimeAsync(5);
  f.read.onsuccess();
  f.tx.oncomplete();
  await expect(pending).resolves.toEqual({ status: 'committed', value: true });
  await vi.advanceTimersByTimeAsync(100);
  expect(f.tx.abort).not.toHaveBeenCalled();
});
