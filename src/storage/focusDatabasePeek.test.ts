import { afterEach, expect, it, vi } from 'vitest';
import { peekFocusDatabase } from './focusDatabasePeek';

afterEach(() => vi.useRealTimers());

function setupRequest() {
  const request = {
    onupgradeneeded: () => {},
    onblocked: () => {},
    onerror: () => {},
    onsuccess: () => {},
    transaction: { abort: vi.fn() },
    result: { close: vi.fn() },
  };
  const open = vi.fn(() => request as unknown as IDBOpenDBRequest);
  const databases = vi.fn(async () => [{ name: 'tally.focus', version: 1 }]);
  return { open, databases, request };
}

it('never opens a missing or unreadable database inventory', async () => {
  const open = vi.fn();
  await expect(peekFocusDatabase({ databases: async () => [], open })).resolves.toEqual({ status: 'absent' });
  await expect(peekFocusDatabase({ databases: async () => { throw new Error('Unavailable'); }, open }))
    .resolves.toEqual({ status: 'unavailable', reason: 'inventory-unavailable' });
  await expect(peekFocusDatabase(undefined)).resolves.toEqual({ status: 'unavailable', reason: 'inventory-unavailable' });
  expect(open).not.toHaveBeenCalled();
});

it('does not open a newer database', async () => {
  const open = vi.fn();
  await expect(peekFocusDatabase({ databases: async () => [{ name: 'tally.focus', version: 2 }], open }))
    .resolves.toEqual({ status: 'incompatible', reason: 'database-version' });
  expect(open).not.toHaveBeenCalled();
});

it('does not open when a suspended inventory returns late', async () => {
  vi.useFakeTimers();
  const open = vi.fn();
  let reveal!: (value: IDBDatabaseInfo[]) => void;
  const databases = () => new Promise<IDBDatabaseInfo[]>(resolve => { reveal = resolve; });
  const peek = peekFocusDatabase({ databases, open });
  await vi.advanceTimersByTimeAsync(1000);
  await expect(peek).resolves.toEqual({ status: 'pending', reason: 'timeout' });
  reveal([{ name: 'tally.focus', version: 1 }]);
  await Promise.resolve();
  expect(open).not.toHaveBeenCalled();
});

it('aborts the open/delete race without committing an empty database', async () => {
  const { request, open, databases } = setupRequest();
  const peek = peekFocusDatabase({ open, databases });
  await Promise.resolve();
  expect(open).toHaveBeenCalledWith('tally.focus');
  request.onupgradeneeded();
  await expect(peek).resolves.toEqual({ status: 'pending', reason: 'database-changed' });
  expect(request.transaction.abort).toHaveBeenCalledTimes(1);
});

it('aborts a create event even after the probe already timed out', async () => {
  vi.useFakeTimers();
  const { request, open, databases } = setupRequest();
  const peek = peekFocusDatabase({ open, databases });
  await vi.advanceTimersByTimeAsync(1000);
  await expect(peek).resolves.toEqual({ status: 'pending', reason: 'timeout' });
  request.onupgradeneeded();
  expect(request.transaction.abort).toHaveBeenCalledTimes(1);
});

it('closes a DB that opens only after timeout or a blocked event', async () => {
  vi.useFakeTimers();
  for (const condition of ['timeout', 'blocked'] as const) {
    const { request, open, databases } = setupRequest();
    const peek = peekFocusDatabase({ open, databases });
    await Promise.resolve();
    if (condition === 'blocked') request.onblocked();
    else await vi.advanceTimersByTimeAsync(1000);
    await expect(peek).resolves.toEqual({ status: 'pending', reason: condition });
    request.onsuccess();
    expect(request.result.close).toHaveBeenCalledTimes(1);
  }
});

it('does not report empty for an open failure', async () => {
  const { request, open, databases } = setupRequest();
  const peek = peekFocusDatabase({ open, databases });
  await Promise.resolve();
  request.onerror();
  await expect(peek).resolves.toEqual({ status: 'unavailable', reason: 'read-failed' });
});
