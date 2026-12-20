import { expect, it, vi } from 'vitest';
import { inspectProfileBackup } from './profileBackup';

const session = {
  id: 'ab12ee37-881d-4263-93f9-2af31ce54c87',
  studyDate: '2026-12-19', createdAt: 1, subject: 'Private subject', topic: 'Private topic',
  minutes: 600, confidence: 4,
};
const other = { ...session, id: '31c1eff8-012d-4300-b38d-3c335f594b7c' };

function backup(sessions: unknown, goalMinutes = 600) {
  return new TextEncoder().encode(JSON.stringify({
    format: 'tally-backup', formatVersion: 1, appVersion: '1.4.0', exportedAt: '2026-12-19T12:00:00.000Z',
    data: { schemaVersion: 1, sessions, goalMinutes, exams: [], theme: 'system' },
    focus: { schemaVersion: 1, settings: null, pendingReviews: [], presets: [] },
  }));
}

it('reports the total and first five problems in file order without exposing private fields', () => {
  const report = vi.fn();
  const bytes = backup([session, { ...session, id: session.id.toUpperCase() }, other,
    { ...session, minutes: 0 }, null, null, null]);
  expect(inspectProfileBackup(bytes, report)).toEqual({ kind: 'invalid-profile' });
  expect(report).toHaveBeenCalledExactlyOnceWith({
    kind: 'invalid-session-list', problemCount: 6,
    problems: [
      { index: 1, code: 'duplicate-id' }, { index: 2, code: 'daily-minutes-exceeded' },
      { index: 3, code: 'invalid-session' }, { index: 4, code: 'invalid-session' },
      { index: 5, code: 'invalid-session' },
    ],
  });
});

it('rejects case-only UUID duplicates even when the caller does not request diagnostics', () => {
  const bytes = backup([session, { ...session, id: session.id.toUpperCase() }]);
  expect(inspectProfileBackup(bytes)).toEqual({ kind: 'invalid-profile' });
});

it('keeps identical sessions with distinct IDs and skips session diagnostics for unrelated failures', () => {
  const report = vi.fn();
  expect(inspectProfileBackup(backup([session, other]), report)).toMatchObject({
    kind: 'validated', profile: { data: { sessions: [session, other] } },
  });
  expect(inspectProfileBackup(backup([session], -1), report)).toEqual({ kind: 'invalid-profile' });
  expect(report).not.toHaveBeenCalled();
});
