import { expect, it, vi } from 'vitest';
import { createLocalStorage } from './local';

const primary = 'tally.data';
const backup = 'tally.recovery';
const maths = {
  id: '1fa1f704-99e8-48cc-87c5-53916e84be8a', createdAt: 1797465600000,
  studyDate: '2026-12-16', subject: 'Maths', minutes: 45, confidence: 3,
};
const science = { ...maths, id: '2fa1f704-99e8-48cc-87c5-53916e84be8a', subject: 'Science', minutes: 30 };
const data = { schemaVersion: 1, sessions: [maths], goalMinutes: 600, theme: 'system' as const };
const mixed = JSON.stringify({ ...data, sessions: [maths, { ...science, minutes: -1 }] });
const malformed = '{"sessions":';
function fail(): never { throw new DOMException('Unavailable', 'SecurityError'); }

function fixture(raw?: string) {
  const keys = new Map([['other', 'keep']]);
  if (raw !== undefined) keys.set(primary, raw);
  const io = {
    getItem: vi.fn((key: string) => keys.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { keys.set(key, value); }),
    removeItem: vi.fn((key: string) => { keys.delete(key); }),
  };
  return { keys, io, store: createLocalStorage(() => io) };
}

it('ST-01 opens missing data in memory only', () => {
  const { store, io } = fixture();
  expect(store.load()).toMatchObject({ sessions: [], goalMinutes: 600, theme: 'system', notice: null });
  expect(io.setItem).not.toHaveBeenCalled();
});

it.each([primary, backup])('ST-14 refuses a stale retry when %s changes', key => {
  const { store, io, keys } = fixture();
  keys.set(backup, '');
  expect(store.load()).toMatchObject({ sessions: [], writable: true, notice: expect.stringMatching(/backup/i) });
  expect(io.setItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
  keys.set(key, 'changed');
  expect(store.retryBackupRemoval()).toBe(false);
  expect(io.removeItem).not.toHaveBeenCalled();
});

it.each([[malformed, 0], ['', 0], [mixed, 1]] as const)(
  'ST-02/03/07/08/10 backs up %s once, reloads and accepts a new session',
  (raw, count) => {
    const { store, io, keys } = fixture(raw);
    const loaded = store.load();
    expect(loaded.notice).toContain(count + ' recovered');
    if (count) expect(loaded.notice).toContain('1 skipped');
    expect(loaded.goalMinutes).toBe(600);
    expect(io.setItem).toHaveBeenNthCalledWith(1, backup, raw);
    const reopened = createLocalStorage(() => io);
    expect(reopened.load().sessions).toEqual(count ? [maths] : []);
    expect(io.setItem).toHaveBeenCalledTimes(2);
    expect(reopened.save({ ...data, sessions: [...loaded.sessions, science] })).toBe(true);
    expect(JSON.parse(keys.get(primary)!).sessions).toEqual(count ? [maths, science] : [science]);
    expect(keys.get(backup)).toBe(raw);
  },
);

it('flags incomplete History when repair skips a session', () => {
  const { store } = fixture(mixed);
  expect(store.load()).toMatchObject({ sessions: [maths], writable: true, loadFailed: true });
});

it('keeps empty History available when repair only resets the goal', () => {
  const raw = JSON.stringify({ ...data, sessions: [], goalMinutes: -1 });
  const { store, keys } = fixture(raw);
  expect(store.load()).toMatchObject({ sessions: [], goalMinutes: 600, writable: true, loadFailed: false });
  expect(keys.get(backup)).toBe(raw);
});

it('ST-04 blocks access and read errors', () => {
  const { io, store } = fixture();
  io.getItem.mockImplementation(fail);
  for (const adapter of [store, createLocalStorage(fail)]) {
    expect(adapter.load()).toMatchObject({ writable: false, notice: expect.stringMatching(/unavailable/i) });
    expect(adapter.saveTheme('dark')).toBe(false);
  }
});

it.each([[[maths, science]], [[{ ...maths, minutes: 60 }]], [[]]])(
  'ST-05/06 preserves the committed snapshot on quota failure %j', (sessions) => {
    const { store, io, keys } = fixture(JSON.stringify(data));
    store.load();
    io.setItem.mockImplementation(() => { throw new DOMException('', 'QuotaExceededError'); });
    expect(store.save({ ...data, sessions })).toBe(false);
    expect(io.setItem).toHaveBeenCalledTimes(1);
    expect(store.load().sessions).toEqual([maths]);
    expect(keys.get(primary)).toBe(JSON.stringify(data));
  },
);

it.each(['write', 'mismatch', 'occupied', 'read', 'verify', 'replace'])(
  'ST-09/12/15 blocks writes after backup or recovery failure %s', (fault) => {
    const { store, io, keys } = fixture(mixed);
    if (fault === 'occupied') keys.set(backup, 'previous');
    if (fault === 'read') io.getItem.mockReturnValueOnce(mixed).mockImplementationOnce(fail);
    if (fault === 'verify') io.getItem.mockReturnValueOnce(mixed).mockReturnValueOnce(null).mockImplementationOnce(fail);
    if (fault === 'mismatch') io.setItem.mockImplementationOnce(() => { keys.set(backup, 'different'); });
    if (fault === 'write') io.setItem.mockImplementationOnce(fail);
    if (fault === 'replace') io.setItem.mockImplementation((key, value) => {
      if (key === primary) fail();
      keys.set(key, value);
    });
    expect(store.load()).toMatchObject({ writable: false, notice: expect.any(String) });
    expect(store.saveTheme('light')).toBe(false);
    expect(keys.get(primary)).toBe(mixed);
    if (fault === 'occupied') expect(keys.get(backup)).toBe('previous');
  },
);

it.each([{ schemaVersion: 2 }, { schemaVersion: 0 }, { sessions: [maths, maths] },
  { sessions: [maths, { ...science, minutes: 1440 }] }])(
  'ST-13 protects incompatible versions and conflicts %j', (change) => {
    const { store, io } = fixture(JSON.stringify({ ...data, ...change }));
    expect(store.load().writable).toBe(false);
    expect(store.saveTheme('light')).toBe(false);
    expect(io.setItem).not.toHaveBeenCalled();
  },
);

it('preserves hidden data and rejects stale writes', () => {
  const original = { ...data, exams: [{ name: 'Past' }], timer: { status: 'paused' }, extra: true };
  const { store, keys } = fixture(JSON.stringify(original));
  store.load();
  expect(store.saveTheme('dark')).toBe(true);
  expect(JSON.parse(keys.get(primary)!)).toEqual({ ...original, theme: 'dark' });
  keys.set(primary, 'changed');
  expect(store.saveTheme('light')).toBe(false);
  expect(keys.get(primary)).toBe('changed');
});

it('reloads a primary changed during backup verification', () => {
  const { store, io, keys } = fixture(mixed);
  io.setItem.mockImplementationOnce((key, value) => {
    keys.set(key, value);
    keys.set(primary, JSON.stringify({ ...data, goalMinutes: 300 }));
  });
  expect(store.load().goalMinutes).toBe(300);
  expect(io.setItem).toHaveBeenCalledTimes(1);
});

it.each(['success', 'primary', 'backup'])('ST-11/14 reset order and retry %s', (fault) => {
  const { keys, store, io } = fixture(JSON.stringify(data));
  keys.set(backup, mixed);
  store.load();
  if (fault === 'primary') io.removeItem.mockImplementationOnce(fail);
  if (fault === 'backup') io.removeItem.mockImplementationOnce(key => { keys.delete(key); }).mockImplementationOnce(fail);
  expect(store.resetConfirmed()).toBe(fault === 'success');
  expect(io.removeItem).toHaveBeenNthCalledWith(1, primary);
  expect(keys.has(primary)).toBe(fault === 'primary');
  expect(keys.has(backup)).toBe(fault !== 'success');
  if (fault === 'backup') {
    expect(store.load().notice).toMatch(/incomplete/i);
    const reopened = createLocalStorage(() => io);
    expect(reopened.load().notice).toMatch(/backup/i);
    expect(reopened.load().notice).not.toMatch(/reset/i);
    expect(keys.get(backup)).toBe(mixed);
    expect(reopened.retryBackupRemoval()).toBe(true);
    expect(reopened.load().notice).toBeNull();
    expect(io.removeItem.mock.calls).toEqual([[primary], [backup], [backup]]);
    expect(keys.has(backup)).toBe(false);
  }
  expect(keys.get('other')).toBe('keep');
});
