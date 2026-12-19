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

it.each([
  [{}, false], [{ exams: [], timer: null }, false],
  [{ exams: [{ name: 'Past' }] }, true], [{ timer: { status: 'completed' } }, true],
] as const)('SD2 reports persisted study tools for %j', (tools, expected) => {
  const { store } = fixture(JSON.stringify({ ...data, sessions: [], ...tools }));
  expect(store.load().hasStudyToolsData).toBe(expected);
  expect(store.saveTheme('dark')).toBe(true);
  expect(store.load().hasStudyToolsData).toBe(expected);
  expect(store.resetConfirmed()).toBe('success');
  expect(store.load().hasStudyToolsData).toBe(false);
});

it.each([undefined, JSON.stringify(data)])('protects a changed primary after opening %s', original => {
  const { store, keys, io } = fixture(original);
  keys.set(backup, mixed);
  store.load();
  keys.set(primary, 'changed');
  expect(store.resetConfirmed()).toBe('failed');
  expect(store.load()).toMatchObject({ writable: false, backupPending: false, notice: expect.stringMatching(/reload/i) });
  expect(io.removeItem).not.toHaveBeenCalled();
  expect(keys.get(backup)).toBe(mixed);
});

it.each([undefined, JSON.stringify(data)])('refuses a delivered primary conflict before reset reads (%s)', original => {
  const { store, keys, io } = fixture(original);
  keys.set(backup, mixed);
  store.load();
  const latest = JSON.stringify({ ...data, sessions: [maths, science] });
  keys.set(primary, latest);
  io.getItem.mockImplementation((key) => key === primary ? original ?? null : keys.get(key) ?? null);
  store.observePrimaryChange({
    isTrusted: true, storageArea: io, key: primary, oldValue: original ?? null, newValue: latest,
  } as unknown as StorageEvent);
  io.getItem.mockClear();

  expect(store.resetConfirmed()).toBe('failed');
  expect(store.resetConfirmed()).toBe('failed');
  expect(store.load()).toMatchObject({ writable: false, notice: 'Stored data changed. Reload before clearing data.' });
  expect(io.getItem).not.toHaveBeenCalled();
  expect(io.setItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
  expect(keys.get(primary)).toBe(latest);
  expect(keys.get(backup)).toBe(mixed);
});

it('preserves the opened backup-only snapshot if primary removal fails', () => {
  const { store, io, keys } = fixture();
  keys.set(backup, mixed);
  const before = store.load();
  io.removeItem.mockImplementationOnce(fail);
  expect(store.resetConfirmed()).toBe('failed');
  expect(store.load()).toBe(before);
  expect(keys.get(backup)).toBe(mixed);
});

it('protects a changed backup on a backup-only reset', () => {
  const { store, io, keys } = fixture();
  keys.set(backup, mixed);
  store.load();
  keys.set(backup, 'changed');
  expect(store.resetConfirmed()).toBe('failed');
  expect(io.removeItem).not.toHaveBeenCalled();
});

it('protects an unsupported version on reset', () => {
  const { store, io } = fixture('{"schemaVersion":2}');
  store.load();
  expect(store.resetConfirmed()).toBe('failed');
  expect(io.removeItem).not.toHaveBeenCalled();
});

it.each([primary, backup])('ST-14 refuses a stale retry when %s changes', key => {
  const { store, io, keys } = fixture();
  keys.set(backup, '');
  expect(store.load()).toMatchObject({ sessions: [], writable: true, notice: expect.stringMatching(/backup/i) });
  expect(io.setItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
  keys.set(key, 'changed');
  expect(store.retryBackupRemoval()).toBe(false);
  expect(store.load().backupPending).toBe(false);
  expect(io.removeItem).not.toHaveBeenCalled();
});

it.each(['replacement', 'removal', 'clear', 'equal-again'] as const)(
  'an observed %s retires a known backup retry even if a getter still reports the old copy', (scenario) => {
    const { store, io, keys } = fixture();
    keys.set(backup, 'original fictional recovery');
    expect(store.load().backupPending).toBe(true);
    const event = (key: string | null, oldValue: string | null, newValue: string | null) => (
      store.observePrimaryChange({ isTrusted: true, storageArea: io, key, oldValue, newValue } as unknown as StorageEvent)
    );
    const original = keys.get(backup)!;
    const next = 'new fictional recovery';
    if (scenario === 'replacement' || scenario === 'equal-again') {
      keys.set(backup, next);
      event(backup, original, next);
    } else if (scenario === 'clear') {
      keys.clear();
      event(null, null, null);
    } else {
      keys.delete(backup);
      event(backup, original, null);
    }
    if (scenario === 'equal-again') {
      keys.set(backup, original);
      event(backup, next, original);
    }
    const expected = keys.get(backup);
    expect(io.setItem).not.toHaveBeenCalled();
    expect(io.removeItem).not.toHaveBeenCalled();
    io.getItem.mockImplementation((key) => key === backup ? original : keys.get(key) ?? null);
    io.getItem.mockClear();

    expect(store.retryBackupRemoval()).toBe(false);
    expect(store.retryBackupRemoval()).toBe(false);
    expect(store.load()).toMatchObject({
      backupPending: false, writable: false, notice: 'Stored data changed. Reload before removing a backup.',
    });
    expect(io.getItem).not.toHaveBeenCalled();
    expect(io.setItem).not.toHaveBeenCalled();
    expect(io.removeItem).not.toHaveBeenCalled();
    expect(keys.get(backup)).toBe(expected);
  },
);

it('protects a pending backup after an observed primary change, even when the primary getter reports absence', () => {
  const { store, io, keys } = fixture();
  keys.set(backup, 'fictional recovery');
  store.load();
  const latest = JSON.stringify(data);
  keys.set(primary, latest);
  store.observePrimaryChange({
    isTrusted: true, storageArea: io, key: primary, oldValue: null, newValue: latest,
  } as unknown as StorageEvent);
  io.getItem.mockImplementation(key => key === primary ? null : keys.get(key) ?? null);
  io.getItem.mockClear();
  expect(store.retryBackupRemoval()).toBe(false);
  expect(io.getItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
  expect(keys.get(primary)).toBe(latest);
  expect(keys.get(backup)).toBe('fictional recovery');
});

it('untrusted, wrong-area, unrelated and unchanged backup events do not block an exact retry', () => {
  const { store, io, keys } = fixture();
  keys.set(backup, 'fictional recovery');
  store.load();
  const event = { isTrusted: true, storageArea: io, key: backup, oldValue: 'fictional recovery', newValue: 'changed' };
  for (const noise of [
    { isTrusted: false }, { storageArea: {} }, { key: 'other' }, { newValue: event.oldValue },
  ]) store.observePrimaryChange({ ...event, ...noise } as unknown as StorageEvent);
  expect(io.removeItem).not.toHaveBeenCalled();
  expect(store.retryBackupRemoval()).toBe(true);
  expect(io.removeItem).toHaveBeenCalledExactlyOnceWith(backup);
  expect(keys.has(backup)).toBe(false);
});

it('a recovery event before a pending retry exists does not poison a later confirmed reset', () => {
  const { store, io, keys } = fixture(JSON.stringify(data));
  store.load();
  keys.set(backup, 'fictional recovery');
  store.observePrimaryChange({
    isTrusted: true, storageArea: io, key: backup, oldValue: null, newValue: keys.get(backup),
  } as unknown as StorageEvent);
  expect(store.retryBackupRemoval()).toBe(false);
  expect(io.removeItem).not.toHaveBeenCalled();
  expect(store.resetConfirmed()).toBe('success');
  expect(io.removeItem.mock.calls).toEqual([[primary], [backup]]);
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
    const original = JSON.stringify({ ...data, ...change });
    const { store, io, keys } = fixture(original);
    keys.set(backup, 'prior recovery');
    expect(store.load().writable).toBe(false);
    expect(store.saveTheme('light')).toBe(false);
    expect(io.setItem).not.toHaveBeenCalled();
    expect(keys.get(primary)).toBe(original);
    expect(keys.get(backup)).toBe('prior recovery');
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
  expect(store.resetConfirmed()).toBe(fault === 'success' ? 'success' : fault === 'backup' ? 'incomplete' : 'failed');
  expect(io.removeItem).toHaveBeenNthCalledWith(1, primary);
  expect(keys.has(primary)).toBe(fault === 'primary');
  expect(keys.has(backup)).toBe(fault !== 'success');
  if (fault === 'backup') {
    expect(store.load().backupPending).toBe(true);
    expect(store.load().notice).toMatch(/incomplete/i);
    const reopened = createLocalStorage(() => io);
    expect(reopened.load().notice).toMatch(/backup/i);
    expect(reopened.load().backupPending).toBe(true);
    expect(reopened.load().notice).not.toMatch(/reset/i);
    expect(keys.get(backup)).toBe(mixed);
    expect(reopened.retryBackupRemoval()).toBe(true);
    expect(reopened.load().backupPending).toBe(false);
    expect(reopened.load().notice).toBeNull();
    expect(io.removeItem.mock.calls).toEqual([[primary], [backup], [backup]]);
    expect(keys.has(backup)).toBe(false);
  }
  expect(keys.get('other')).toBe('keep');
});

const exam = { id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Maths', examDate: '2026-12-20' };
const pastExam = { ...exam, id: '4fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Mock', examDate: '2026-12-15' };

it('B1: loads saved exams, including past ones, without writing', () => {
  const { store, io } = fixture(JSON.stringify({ ...data, exams: [exam, pastExam], timer: null }));
  expect(store.load()).toMatchObject({ exams: [exam, pastExam], examsReadable: true, hasStudyToolsData: true });
  expect(io.setItem).not.toHaveBeenCalled();
});

it('B1: missing exams read as an empty readable list', () => {
  const { store } = fixture(JSON.stringify(data));
  expect(store.load()).toMatchObject({ exams: [], examsReadable: true, hasStudyToolsData: false });
});

it('B1: saveExams writes only exams and keeps sessions, timer and unknown fields', () => {
  const original = { ...data, exams: [], timer: { status: 'paused' }, extra: true };
  const { store, keys } = fixture(JSON.stringify(original));
  expect(store.saveExams([exam])).toBe(true);
  expect(JSON.parse(keys.get(primary)!)).toEqual({ ...original, exams: [exam] });
  expect(store.load().exams).toEqual([exam]);
});

it('B1: saveExams on fresh storage creates the full envelope', () => {
  const { store, keys } = fixture();
  expect(store.saveExams([exam])).toBe(true);
  expect(JSON.parse(keys.get(primary)!)).toEqual({
    schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system', exams: [exam], timer: null,
  });
});

it.each([
  ['an invalid entry', [{ ...exam, name: '' }]],
  ['duplicate ids', [exam, exam]],
])('B1: saveExams rejects %s without writing', (_label, exams) => {
  const { store, io } = fixture(JSON.stringify(data));
  expect(store.saveExams(exams as never)).toBe(false);
  expect(io.setItem).not.toHaveBeenCalled();
});

it('B1: unsupported saved exams stay untouched; saving sessions and refusing exam writes both keep them', () => {
  const odd = [{ name: 'Future shape' }];
  const original = { ...data, exams: odd };
  const { store, keys } = fixture(JSON.stringify(original));
  expect(store.load()).toMatchObject({ exams: [], examsReadable: false, hasStudyToolsData: true });
  expect(store.saveExams([exam])).toBe(false);
  expect(store.save({ ...store.load(), sessions: [maths, science] })).toBe(true);
  expect(JSON.parse(keys.get(primary)!)).toEqual({ ...original, sessions: [maths, science] });
});

it('B1: saving sessions or the goal keeps saved exams', () => {
  const original = { ...data, exams: [exam, pastExam], timer: null };
  const { store, keys } = fixture(JSON.stringify(original));
  expect(store.save({ ...store.load(), goalMinutes: 300 })).toBe(true);
  expect(JSON.parse(keys.get(primary)!)).toEqual({ ...original, goalMinutes: 300 });
});

it('B1: saveExams refuses a stale primary', () => {
  const { store, keys } = fixture(JSON.stringify(data));
  store.load();
  keys.set(primary, 'changed');
  expect(store.saveExams([exam])).toBe(false);
  expect(keys.get(primary)).toBe('changed');
});

it('B1: confirmed reset clears exams', () => {
  const { store, keys } = fixture(JSON.stringify({ ...data, exams: [exam] }));
  expect(store.resetConfirmed()).toBe('success');
  expect(keys.has(primary)).toBe(false);
  expect(store.load()).toMatchObject({ exams: [], hasStudyToolsData: false });
});

it('checks only the exact ordered saved rows without writing', () => {
  const { store, io } = fixture(JSON.stringify({ ...data, sessions: [maths, science] }));
  expect(store.verifyComparisonSnapshot([maths, science])).toBe(false);
  store.load();
  expect(store.verifyComparisonSnapshot([{ ...maths }, { ...science }])).toBe(true);
  expect(store.verifyComparisonSnapshot([science, maths])).toBe(false);
  expect(store.verifyComparisonSnapshot([maths])).toBe(false);
  expect(store.verifyComparisonSnapshot([{ ...maths, minutes: 40 }, science])).toBe(false);
  expect(io.setItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
});

it.each([undefined, JSON.stringify(data)])('rejects a remaining or unreadable recovery copy (%s)', raw => {
  const { store, keys, io } = fixture(raw);
  keys.set(backup, 'original');
  const opened = store.load();
  expect(store.verifyComparisonSnapshot(opened.sessions)).toBe(false);
  keys.delete(backup);
  expect(store.verifyComparisonSnapshot(opened.sessions)).toBe(true);
  io.getItem.mockImplementation(key => key === backup ? fail() : keys.get(key) ?? null);
  expect(store.verifyComparisonSnapshot(opened.sessions)).toBe(false);
  expect(io.setItem).not.toHaveBeenCalled();
  expect(io.removeItem).not.toHaveBeenCalled();
});

it('does not let identical bytes re-enable comparison after a trusted relevant event', () => {
  const original = JSON.stringify(data);
  const { store, io } = fixture(original);
  const rows = store.load().sessions;
  const event = (key: string | null, isTrusted: boolean, storageArea: unknown = io) =>
    ({ key, isTrusted, storageArea }) as unknown as StorageEvent;
  expect(store.observeComparisonChange(event(primary, false))).toBe(false);
  expect(store.observeComparisonChange(event('unrelated', true))).toBe(false);
  expect(store.observeComparisonChange(event(primary, true, {}))).toBe(false);
  expect(store.verifyComparisonSnapshot(rows)).toBe(true);
  expect(store.observeComparisonChange(event(backup, true))).toBe(true);
  expect(store.verifyComparisonSnapshot(rows)).toBe(false);
  const fresh = createLocalStorage(() => io);
  expect(fresh.verifyComparisonSnapshot(fresh.load().sessions)).toBe(true);
});

it('refuses an observed byte mismatch even if the old bytes reappear', () => {
  const original = JSON.stringify(data);
  const { store, keys } = fixture(original);
  const rows = store.load().sessions;
  expect(store.verifyComparisonSnapshot(rows)).toBe(true);
  keys.set(primary, JSON.stringify({ ...data, sessions: [science] }));
  expect(store.verifyComparisonSnapshot(rows)).toBe(false);
  keys.set(primary, original);
  expect(store.verifyComparisonSnapshot(rows)).toBe(false);
});
