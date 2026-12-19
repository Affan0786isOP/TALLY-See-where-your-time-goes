import { describe, expect, it } from 'vitest';
import { projectCurrentBackupPrimary } from './backupPrimary';
import type { Exam } from './exam';
import type { Session } from './session';

const session: Session = {
  id: '00000000-0000-4000-8000-000000000001',
  studyDate: '2026-12-19', createdAt: 42, subject: 'Fictional science', topic: 'Fictional notes',
  minutes: 30, confidence: 4,
};
const exam: Exam = {
  id: '00000000-0000-4000-8000-000000000009',
  name: 'Fictional past exam', subject: '', examDate: '2000-02-29',
};
const primary = { schemaVersion: 1, sessions: [session], goalMinutes: 600, exams: [exam], theme: 'system' } as const;
const candidate = (data: unknown) => ({ kind: 'current-primary-candidate', schemaVersion: 1, data });

describe('current primary business projection', () => {
  it('keeps valid current records, including past exams, while dropping unrelated root and nested fields', () => {
    const input = {
      ...primary,
      sessions: [{ ...session, unaccepted: 'session extra' }],
      exams: [{ ...exam, unaccepted: 'exam extra' }],
      timer: { state: 'running' },
      generation: 'synthetic', minWriter: '1.4', activeUndo: {}, pendingUndo: {}, pendingImport: {},
      resetPending: true, lastBackupStartedAt: 123, focus: {}, recovery: {},
    };
    expect(projectCurrentBackupPrimary(input)).toEqual(candidate({
      sessions: [session], goalMinutes: 600, exams: [exam], theme: 'system',
    }));
    expect(input.sessions[0]).toHaveProperty('unaccepted', 'session extra');
    expect(input).toHaveProperty('timer.state', 'running');
  });

  it('treats a genuinely absent optional exams field as empty, as current storage does', () => {
    const input = { schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'dark' };
    expect(projectCurrentBackupPrimary(input)).toEqual(candidate({
      sessions: [], goalMinutes: 600, exams: [], theme: 'dark',
    }));
  });

  it('distinguishes missing current fields, a non-object, and an unversioned primary', () => {
    for (const field of ['sessions', 'goalMinutes', 'theme'] as const) {
      const snapshot = { ...primary } as Record<string, unknown>;
      delete snapshot[field];
      expect(projectCurrentBackupPrimary(snapshot)).toEqual({ kind: 'blocked', reason: 'missing-field', field });
    }
    for (const input of [[], null, 'not parsed']) {
      expect(projectCurrentBackupPrimary(input)).toEqual({ kind: 'blocked', reason: 'not-an-object' });
    }
    expect(projectCurrentBackupPrimary({ sessions: [session], goalMinutes: 600, exams: [exam], theme: 'light' }))
      .toEqual({ kind: 'blocked', reason: 'unversioned-schema' });
  });

  it.each([0, 2, '1', null, undefined])('does not repair or migrate schema %s', (schemaVersion) => {
    expect(projectCurrentBackupPrimary({ ...primary, schemaVersion })).toEqual({ kind: 'blocked', reason: 'unsupported-schema' });
  });

  it('rejects invalid session lists atomically and preserves only bounded row diagnostics', () => {
    const second = { ...session, id: '00000000-0000-4000-8000-000000000002', minutes: 0 };
    expect(projectCurrentBackupPrimary({ ...primary, sessions: [session, second, session] })).toEqual({
      kind: 'blocked', reason: 'invalid-sessions', sessions: {
        kind: 'invalid-session-list', problemCount: 2, problems: [
          { index: 1, code: 'invalid-session' }, { index: 2, code: 'duplicate-id' },
        ],
      },
    });
    expect(projectCurrentBackupPrimary({ ...primary, sessions: null })).toMatchObject({ kind: 'blocked', reason: 'invalid-sessions' });
  });

  it('matches whole-minute goal boundaries without coercion, and does not default an invalid theme', () => {
    for (const goalMinutes of [1, 10_080]) {
      expect(projectCurrentBackupPrimary({ ...primary, goalMinutes })).toMatchObject({ kind: 'current-primary-candidate', data: { goalMinutes } });
    }
    for (const goalMinutes of [0, -1, 10_081, 600.5, '600', Infinity, null]) {
      expect(projectCurrentBackupPrimary({ ...primary, goalMinutes })).toEqual({ kind: 'blocked', reason: 'invalid-goal' });
    }
    for (const theme of ['dark', 'light', 'system']) {
      expect(projectCurrentBackupPrimary({ ...primary, theme })).toMatchObject({ kind: 'current-primary-candidate', data: { theme } });
    }
    for (const theme of ['sepia', ' dark', null, 1, undefined]) {
      expect(projectCurrentBackupPrimary({ ...primary, theme })).toEqual({ kind: 'blocked', reason: 'invalid-theme' });
    }
  });

  it('refuses explicit unreadable, malformed or duplicate exams without dropping them', () => {
    for (const exams of [null, undefined, {}, Array(1), [exam, exam], [{ ...exam, name: ' ' }], [{ ...exam, examDate: '2026-02-29' }]]) {
      expect(projectCurrentBackupPrimary({ ...primary, exams })).toEqual({ kind: 'blocked', reason: 'invalid-exams' });
    }
  });

  it('preserves session and exam order and does not alias the input lists or record objects', () => {
    const secondSession = { ...session, id: '00000000-0000-4000-8000-000000000002', subject: 'Foo' };
    const secondExam = { ...exam, id: '00000000-0000-4000-8000-000000000010', name: 'Foo' };
    const input = { ...primary, sessions: [secondSession, session], exams: [secondExam, exam] };
    const result = projectCurrentBackupPrimary(input);
    expect(result).toEqual(candidate({ sessions: input.sessions, exams: input.exams, goalMinutes: 600, theme: 'system' }));
    if (result.kind !== 'current-primary-candidate') throw new Error('Expected a current candidate');
    expect(result.data.sessions).not.toBe(input.sessions);
    expect(result.data.sessions[0]).not.toBe(secondSession);
    expect(result.data.exams).not.toBe(input.exams);
    expect(result.data.exams[0]).not.toBe(secondExam);
  });
});
