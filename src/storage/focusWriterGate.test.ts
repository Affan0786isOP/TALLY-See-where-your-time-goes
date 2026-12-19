import { describe, expect, it, vi } from 'vitest';
import { checkFocusWriter, SHARED_FOCUS_KEY, STUDY_DATA_KEY, TALLY_WRITE_LOCK, underFocusWriterLock } from './focusWriterGate';

const saved = { schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system' };
function fakeStorage(records: Record<string, string> = {}) {
  const values = new Map(Object.entries(records));
  return { values, getItem: vi.fn((key: string) => values.get(key) ?? null) };
}

function delayedLock() {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => { release = resolve; });
  const request = vi.fn(async (_name: string, _options: LockOptions, callback: () => unknown) => {
    await waiting;
    return callback();
  });
  return { locks: { request } as unknown as Pick<LockManager, 'request'>, request, release };
}

describe('Focus forward writer gate', () => {
  it.each([undefined, '1.3', '1.2', '0.99'])('recognises compatible and unmarked envelopes (%s)', (minWriter) => {
    const raw = JSON.stringify({ ...saved, minWriter });
    expect(checkFocusWriter(fakeStorage({ [STUDY_DATA_KEY]: raw })))
      .toEqual({ status: 'ok', primaryRaw: raw, focusRaw: null });
  });

  it.each(['1.4', '1.10', '2.0'])('rejects a newer writer numerically (%s)', (minWriter) => {
    const raw = JSON.stringify({ ...saved, minWriter });
    expect(checkFocusWriter(fakeStorage({ [STUDY_DATA_KEY]: raw }))).toEqual({ status: 'newer-writer' });
  });

  it.each([null, 1.4, '1.02', '1.3.0', '1.4\n', '1.9007199254740992'])('rejects a malformed floor (%s)', (minWriter) => {
    const raw = JSON.stringify({ ...saved, minWriter });
    expect(checkFocusWriter(fakeStorage({ [STUDY_DATA_KEY]: raw }))).toEqual({ status: 'unreadable' });
  });

  it.each([
    [null, 'unreadable'],
    [{ schemaVersion: 2, minWriter: '1.3' }, 'unreadable'],
    [{ schemaVersion: 1, minWriter: '1.3' }, 'reset-pending'],
    [{ schemaVersion: 1, minWriter: '1.4' }, 'newer-writer'],
    [{ schemaVersion: 1 }, 'unreadable'],
  ])('gives the marker priority even if the primary is absent (%j)', (resetPending, status) => {
    const focus = JSON.stringify({ schemaVersion: 1, resetPending });
    const store = fakeStorage({ [SHARED_FOCUS_KEY]: focus });
    expect(checkFocusWriter(store)).toEqual({ status });
    expect(store.getItem).toHaveBeenCalledWith(SHARED_FOCUS_KEY);
    expect(store.getItem).not.toHaveBeenCalledWith(STUDY_DATA_KEY);
    expect(store.values.get(SHARED_FOCUS_KEY)).toBe(focus);
  });

  it('never treats a storage read error, a corrupt envelope, or an unsupported schema as absent', () => {
    expect(checkFocusWriter({ getItem: () => { throw new DOMException('Denied', 'SecurityError'); } }))
      .toEqual({ status: 'unreadable' });
    for (const raw of ['{', '[]', JSON.stringify({ ...saved, schemaVersion: 2 })]) {
      expect(checkFocusWriter(fakeStorage({ [STUDY_DATA_KEY]: raw }))).toEqual({ status: 'unreadable' });
    }
  });

  it.each(['primary', 'reset-marker'])('reads a suspended writer guard only after lock acquisition (%s)', async (where) => {
    const store = fakeStorage({ [STUDY_DATA_KEY]: JSON.stringify(saved) });
    const lock = delayedLock();
    const perform = vi.fn();
    const pending = underFocusWriterLock(lock.locks, store, perform);
    expect(lock.request).toHaveBeenCalledWith(TALLY_WRITE_LOCK, { mode: 'exclusive' }, expect.any(Function));
    expect(store.getItem).not.toHaveBeenCalled();
    if (where === 'primary') {
      store.values.set(STUDY_DATA_KEY, JSON.stringify({ ...saved, minWriter: '1.4' }));
    } else {
      store.values.delete(STUDY_DATA_KEY);
      store.values.set(SHARED_FOCUS_KEY, JSON.stringify({
        schemaVersion: 1, resetPending: { schemaVersion: 1, minWriter: '1.4' },
      }));
    }
    const before = [...store.values];
    lock.release();
    expect(await pending).toEqual({ status: 'newer-writer' });
    expect(perform).not.toHaveBeenCalled();
    expect([...store.values]).toEqual(before);
  });

  it('does not run shared mutations if locks are unavailable', async () => {
    const perform = vi.fn();
    await expect(underFocusWriterLock(undefined, fakeStorage(), perform)).resolves
      .toEqual({ status: 'uncoordinated' });
    expect(perform).not.toHaveBeenCalled();
  });

  it('reports a thrown operation as uncertain and does not retry', async () => {
    const lock = delayedLock();
    const perform = vi.fn(() => { throw new Error('unknown outcome'); });
    const pending = underFocusWriterLock(lock.locks, fakeStorage(), perform);
    lock.release();
    await expect(pending).resolves.toEqual({ status: 'uncertain' });
    expect(perform).toHaveBeenCalledTimes(1);
  });
});
