import { expect, it, vi } from 'vitest';
import { compareStudyPeriods } from '../../src/domain/periodComparison';
import { createLocalStorage } from '../../src/storage/local';
import { PERIOD_TODAY, periodSessions } from './period-comparison';
import { inspectFictionalComparisonRead as inspect, type ComparisonObservation, type PublishedComparisonView } from './periodComparisonEligibility';

const current = { ...periodSessions[4]!, topic: 'Periodic motion' };
const previous = periodSessions[1]!;
const visible = [current, previous] as const;
const view: PublishedComparisonView = { id: 'view-1', latestInvalidation: null, sessions: visible };
const settled = { state: 'settled', view: view.id, afterInvalidation: null } as const;
const clean: ComparisonObservation = {
  read: settled, primary: { state: 'verified-present', sessions: visible }, recovery: 'verified-absent',
};
const absent = { state: 'verified-absent' } as const;
const compare = (shown: PublishedComparisonView, observed: ComparisonObservation) => {
  const result = inspect(shown, observed);
  return compareStudyPeriods(result.kind === 'eligible' ? result.source : { kind: 'unavailable' }, PERIOD_TODAY);
};

it('matches a cloned ordered settled view and calculates from the verified fictional rows', () => {
  const observed = { ...clean, primary: { state: 'verified-present', sessions: visible.map(row => ({ ...row })) } } as const;
  expect(inspect(view, observed)).toEqual({ kind: 'eligible', source: { kind: 'confirmed-sessions', sessions: visible } });
  expect(compare(view, observed)).toMatchObject({
    kind: 'ready', current: { minutes: 60, sessionCount: 1 }, previous: { minutes: 10, sessionCount: 1 },
    change: { direction: 'more', minutes: 50 },
  });
});

it.each([
  ['verified empty primary', { state: 'verified-present', sessions: [] }],
  ['verified absent primary', absent],
] as const)('allows %s only when matching the empty published view and a known-absent recovery copy', (_label, primary) => {
  const empty = { ...view, sessions: [] };
  const observed = { ...clean, primary };
  expect(compare(empty, observed)).toMatchObject({
    kind: 'ready', current: { sessionCount: 0 }, previous: { sessionCount: 0 }, change: null,
  });
  expect(inspect(view, observed)).toEqual({ kind: 'blocked', reason: 'view-mismatch' });
  expect(compare(empty, { ...observed, recovery: 'unchecked' }).kind).toBe('unavailable');
});

it.each(['missing', 'partial', 'blocked', 'invalid', 'unsupported'] as const)('refuses primary %s rather than treating it as empty', state => {
  const empty = { ...view, sessions: [] };
  const observed = { ...clean, primary: { state } } as const;
  expect(inspect(empty, observed)).toEqual({ kind: 'blocked', reason: state });
  expect(compare(empty, observed)).toEqual({
    kind: 'unavailable', current: { from: '2026-12-13', through: '2026-12-19' },
    previous: { from: '2026-12-06', through: '2026-12-12' },
  });
});

it.each(['present', 'unchecked', 'unreadable'] as const)('refuses a %s recovery observation even with two valid-looking periods', recovery => {
  const observed = { ...clean, recovery };
  expect(inspect(view, observed)).toEqual({ kind: 'blocked', reason: recovery === 'present' ? 'recovery-present' : 'recovery-unknown' });
  expect(compare(view, observed).kind).toBe('unavailable');
});

it.each(['pending', 'unconfirmed', 'unknown', 'observed-stale'] as const)('refuses %s reads even when the rows match', state => {
  expect(inspect(view, { ...clean, read: { state } })).toEqual({ kind: 'blocked', reason: state });
});

it('does not use a different view identity even when records and peer evidence match', () => {
  expect(inspect({ ...view, id: 'view-2' }, clean)).toEqual({ kind: 'blocked', reason: 'different-view' });
});

it('blocks replay after trusted invalidations until a verified read acknowledges the latest boundary', () => {
  const changed = { ...view, latestInvalidation: 'peer-change-1' };
  const ack1 = { ...clean, read: { ...settled, afterInvalidation: 'peer-change-1' } };
  expect(inspect(changed, clean)).toEqual({ kind: 'blocked', reason: 'observed-stale' });
  expect(inspect(changed, ack1).kind).toBe('eligible');
  const changedAgain = { ...view, latestInvalidation: 'peer-change-2' };
  expect(inspect(changedAgain, ack1)).toEqual({ kind: 'blocked', reason: 'observed-stale' });
  expect(inspect(changedAgain, { ...clean, read: { ...settled, afterInvalidation: 'peer-change-2' }, recovery: 'present' }))
    .toEqual({ kind: 'blocked', reason: 'recovery-present' });
  expect(inspect(changedAgain, { ...clean, read: { ...settled, afterInvalidation: 'peer-change-2' } }).kind).toBe('eligible');
});

it.each([
  ['order', [previous, current]],
  ['missing row', [current]],
  ['record ID', [{ ...current, id: '11111111-1111-4111-8111-111111111111' }, previous]],
  ['membership date', [{ ...current, studyDate: previous.studyDate }, previous]],
  ['creation time', [{ ...current, createdAt: current.createdAt + 1 }, previous]],
  ['subject', [{ ...current, subject: 'Fictional composition' }, previous]],
  ['topic', [{ ...current, topic: undefined }, previous]],
  ['duration', [{ ...current, minutes: 20 }, previous]],
  ['confidence', [{ ...current, confidence: current.confidence === 1 ? 2 : 1 }, previous]],
] as const)('rejects a mismatch in %s between shown and verified rows', (_field, sessions) => {
  expect(inspect(view, { ...clean, primary: { state: 'verified-present', sessions } })).toEqual({ kind: 'blocked', reason: 'view-mismatch' });
});

it('refuses invalid rows or colliding identities even if their bytes match the shown values', () => {
  for (const sessions of [[{ ...current, minutes: -1 }], [current, current]]) {
    expect(inspect({ ...view, sessions }, { ...clean, primary: { state: 'verified-present', sessions } }))
      .toEqual({ kind: 'blocked', reason: 'invalid' });
  }
});

// Simulate reopened profiles using the existing adapter and an in-memory,
// read-only port. The eligibility evidence is deliberately supplied by the
// tests: the adapter is NOT upgraded and does not expose this evidence.
function mockReopened(primary: string | null, recovery: string | null) {
  const forbid = vi.fn(() => { throw new Error('fictional profile must not be written'); });
  const adapter = createLocalStorage(() => ({
    getItem: key => key === 'tally.data' ? primary : key === 'tally.recovery' ? recovery : null,
    setItem: forbid,
    removeItem: forbid,
  }));
  return { adapter, forbid };
}
const serialized = (sessions: readonly unknown[]) => JSON.stringify({
  schemaVersion: 1, sessions, goalMinutes: 600, theme: 'system', exams: [], timer: null,
});
const originalRecovery = serialized([current, { ...previous, minutes: -1 }]);

it('blocks a reopened repaired primary with an original recovery copy that the existing CSV status misses', () => {
  const cleanReopen = mockReopened(serialized([current]), null);
  const damagedReopen = mockReopened(serialized([current]), originalRecovery);
  const snapshot = damagedReopen.adapter.load();
  expect(snapshot).toEqual(cleanReopen.adapter.load());
  expect(snapshot).toMatchObject({ writable: true, loadFailed: false, backupPending: false });
  expect(damagedReopen.adapter.verifyCsvSnapshot()).toBe(true);
  const shown = { ...view, sessions: snapshot.sessions };
  const observed = { ...clean, primary: { state: 'verified-present', sessions: snapshot.sessions } } as const;
  expect(compare(shown, observed)).toMatchObject({ kind: 'ready', previous: { sessionCount: 0 }, change: null });
  expect(compare(shown, { ...observed, recovery: 'present' }).kind).toBe('unavailable');
  expect(cleanReopen.forbid).not.toHaveBeenCalled();
  expect(damagedReopen.forbid).not.toHaveBeenCalled();
});

it('blocks a reopened missing primary plus leftover recovery instead of calling both windows empty', () => {
  const emptyReopen = mockReopened(null, null);
  const pendingReopen = mockReopened(null, originalRecovery);
  const snapshot = pendingReopen.adapter.load();
  expect(snapshot).toMatchObject({ writable: true, loadFailed: false, backupPending: true, sessions: [] });
  expect(emptyReopen.adapter.load()).toMatchObject({ backupPending: false, sessions: [] });
  expect(pendingReopen.adapter.verifyCsvSnapshot()).toBe(true);
  const shown = { ...view, sessions: snapshot.sessions };
  const observed = { ...clean, primary: absent };
  expect(compare(shown, observed)).toMatchObject({ kind: 'ready', previous: { sessionCount: 0 }, change: null });
  expect(compare(shown, { ...observed, recovery: 'present' }).kind).toBe('unavailable');
  expect(emptyReopen.forbid).not.toHaveBeenCalled();
  expect(pendingReopen.forbid).not.toHaveBeenCalled();
});
