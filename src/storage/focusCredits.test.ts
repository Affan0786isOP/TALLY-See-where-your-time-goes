import { describe, expect, it } from 'vitest';
import type { Session } from '../domain/session';
import { pruneFocusCredits, validFocusCredits } from './focusCredits';
import type { ProfileFocus } from './profileFocus';

const session = (id: string): Session => ({
  id, studyDate: '2026-01-01', createdAt: 1, subject: 'Maths', minutes: 25, confidence: 3,
});
const sessions = ['a', 'b', 'c'].map(session);
const idle: ProfileFocus = { run: null, pending: [] };
const pendingFocus = (runId: string): ProfileFocus => ({
  run: null, pending: [{ mode: 'countdown', review: { runId, rounds: [], checkElapsed: false } }],
});

describe('validFocusCredits', () => {
  it('accepts empty and well-formed credits', () => {
    expect(validFocusCredits([], sessions, idle)).toBe(true);
    expect(validFocusCredits([{ runId: 'r1', sessionIds: ['a', 'b'] }, { runId: 'r2', sessionIds: ['c'] }], sessions, idle)).toBe(true);
  });

  it.each([
    ['non-array', {}],
    ['sparse array', Array.from({ length: 1 })],
    ['extra key', [{ runId: 'r', sessionIds: ['a'], extra: 1 }]],
    ['missing key', [{ runId: 'r' }]],
    ['empty runId', [{ runId: '', sessionIds: ['a'] }]],
    ['no sessions', [{ runId: 'r', sessionIds: [] }]],
    ['unknown session', [{ runId: 'r', sessionIds: ['zzz'] }]],
    ['duplicate in run', [{ runId: 'r', sessionIds: ['a', 'a'] }]],
    ['case-insensitive duplicate', [{ runId: 'r', sessionIds: ['a', 'A'] }]],
    ['session shared across runs', [{ runId: 'r1', sessionIds: ['a'] }, { runId: 'r2', sessionIds: ['a'] }]],
    ['duplicate run', [{ runId: 'r', sessionIds: ['a'] }, { runId: 'r', sessionIds: ['b'] }]],
    ['non-string session id', [{ runId: 'r', sessionIds: [1] }]],
  ])('rejects %s', (_name, value) => {
    expect(validFocusCredits(value, sessions, idle)).toBe(false);
  });

  it('rejects more than 12 sessions in a run', () => {
    const many = Array.from({ length: 13 }, (_, index) => session(`s${index}`));
    expect(validFocusCredits([{ runId: 'r', sessionIds: many.slice(0, 12).map(s => s.id) }], many, idle)).toBe(true);
    expect(validFocusCredits([{ runId: 'r', sessionIds: many.map(s => s.id) }], many, idle)).toBe(false);
  });

  it('rejects case-insensitive duplicates between existing sessions', () => {
    const both = [session('x'), session('X')];
    expect(validFocusCredits([{ runId: 'r1', sessionIds: ['x'] }, { runId: 'r2', sessionIds: ['X'] }], both, idle)).toBe(false);
  });

  it('rejects a run that is still pending', () => {
    expect(validFocusCredits([{ runId: 'p', sessionIds: ['a'] }], sessions, pendingFocus('p'))).toBe(false);
    expect(validFocusCredits([{ runId: 'q', sessionIds: ['a'] }], sessions, pendingFocus('p'))).toBe(true);
  });
});

describe('pruneFocusCredits', () => {
  it('drops deleted sessions and empty runs', () => {
    expect(pruneFocusCredits([
      { runId: 'r1', sessionIds: ['a', 'gone'] },
      { runId: 'r2', sessionIds: ['gone'] },
    ], sessions)).toEqual([{ runId: 'r1', sessionIds: ['a'] }]);
  });
});
