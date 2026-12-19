import { expect, it } from 'vitest';
import type { Session } from './session';
import { validateBackupSessions } from './backupSessions';

const base: Session = {
  id: 'abcd0000-0000-4000-8000-000000000001',
  studyDate: '2026-12-19',
  createdAt: 42,
  subject: 'Fictional science',
  topic: 'Fictional notes',
  minutes: 30,
  confidence: 4,
};

const second = { ...base, id: 'abcd0000-0000-4000-8000-000000000002' };

it('keeps distinct IDs with identical contents and only copies approved fields in input order', () => {
  const result = validateBackupSessions([
    { ...second, generation: 'do not copy', unknown: true },
    { ...base, topic: undefined, activeUndo: 'do not copy' },
  ]);
  const first = { ...base };
  delete first.topic;
  expect(result).toEqual({ kind: 'valid-session-list', sessions: [second, first] });

  expect(validateBackupSessions([base, second])).toEqual({ kind: 'valid-session-list', sessions: [base, second] });
});

it('keeps the existing case-sensitive equality for ID comparisons', () => {
  const upper = { ...base, id: base.id.toUpperCase() };
  expect(validateBackupSessions([base, upper])).toEqual({ kind: 'valid-session-list', sessions: [base, upper] });
});

it('accepts a verified empty list but rejects a non-list or sparse row', () => {
  expect(validateBackupSessions([])).toEqual({ kind: 'valid-session-list', sessions: [] });
  expect(validateBackupSessions({ sessions: [] })).toEqual({
    kind: 'invalid-session-list', problemCount: 1, problems: [{ code: 'not-an-array' }],
  });
  expect(validateBackupSessions(Array(1))).toEqual({
    kind: 'invalid-session-list', problemCount: 1, problems: [{ index: 0, code: 'invalid-session' }],
  });
});

it('uses the existing session validator for dates, UUIDs, duration, subject, topic and confidence', () => {
  const changes = [
    { studyDate: '2026-02-30' }, { id: 'bad' }, { minutes: 0 }, { subject: 'Extra  spaces' }, { topic: null }, { confidence: 6 },
  ];
  expect(validateBackupSessions(changes.map(patch => ({ ...base, ...patch })))).toEqual({
    kind: 'invalid-session-list', problemCount: 6,
    problems: [0, 1, 2, 3, 4].map(index => ({ index, code: 'invalid-session' })),
  });
});

it('allows 1,440 on each separate day but rejects the first overflow per date', () => {
  const day2 = { ...second, studyDate: '2026-12-20', minutes: 1440 };
  const day1 = { ...base, minutes: 1440 };
  expect(validateBackupSessions([day1, day2])).toEqual({ kind: 'valid-session-list', sessions: [day1, day2] });
  const plus = (id: string, studyDate: string) => ({ ...base, id, studyDate, minutes: 1 });
  expect(validateBackupSessions([
    day1, day2,
    plus('abcd0000-0000-4000-8000-000000000003', day2.studyDate),
    plus('abcd0000-0000-4000-8000-000000000004', day1.studyDate),
    plus('abcd0000-0000-4000-8000-000000000005', day1.studyDate),
  ])).toEqual({
    kind: 'invalid-session-list', problemCount: 2,
    problems: [{ index: 2, code: 'daily-minutes-exceeded' }, { index: 3, code: 'daily-minutes-exceeded' }],
  });
});

it('rejects the full batch, orders overlapping issues deterministically and emits no content', () => {
  const result = validateBackupSessions([
    { ...base, minutes: 1440 },
    { ...second, minutes: 0 },
    base,
    { ...base, studyDate: '2026-12-20' },
    { ...second, topic: 'invalid padded text ' },
    { ...base, studyDate: '2026-12-21' },
  ]);
  expect(result).toEqual({
    kind: 'invalid-session-list', problemCount: 6,
    problems: [
      { index: 1, code: 'invalid-session' },
      { index: 2, code: 'duplicate-id' },
      { index: 2, code: 'daily-minutes-exceeded' },
      { index: 3, code: 'duplicate-id' },
      { index: 4, code: 'invalid-session' },
    ],
  });
  expect(JSON.stringify(result)).not.toMatch(/Fictional|2026-12|abcd|padded text/);
});
