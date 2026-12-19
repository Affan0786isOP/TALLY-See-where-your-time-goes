import { describe, expect, it } from 'vitest';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const begin = Date.UTC(2026, 11, 19, 10);
const start: ProfileCommand = {
  kind: 'start-focus', id: 'run-1', epochMs: begin, config: { mode: 'countdown', minutes: 25 },
  subject: 'Maths', topic: 'Algebra',
};
const finish: ProfileCommand = {
  kind: 'advance-focus', id: start.id, revision: 0, action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
};
const add: ProfileCommand = {
  kind: 'add-session',
  session: { id: 'e145ee37-881d-4263-93f9-2af31ce54c87', createdAt: begin, studyDate: '2026-12-19',
    subject: 'Science', minutes: 30, confidence: 4 },
};

function change(state: ProfileState, token: string, command: ProfileCommand) {
  const result = planProfileMutation(state, { token, expected: state.stamp, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

describe('unified profile', () => {
  it('serializes a manual Add and a recovered timer against the same revision', () => {
    const active = change(initialProfile('fictional')!, 'start', start);
    const logged = change(active, 'manual', add);
    expect(planProfileMutation(logged, { token: 'finish', expected: active.stamp, command: finish }))
      .toEqual({ kind: 'blocked', reason: 'stale' });
    const done = change(logged, 'finish', finish);
    expect(done.focus.run).toBeNull();
    expect(done.focus.pending).toMatchObject([{ review: { runId: start.id, rounds: [{ activeMs: 25 * 60_000 }] } }]);
    expect(done.data.sessions).toEqual([add.session]);
    expect(done.receipts.map(item => item.effect)).toEqual(['start-focus', 'add-session', 'advance-focus']);
    expect(planProfileMutation(done, { token: 'again', expected: done.stamp, command: finish }).kind).toBe('blocked');
  });

  it('keeps pending reviews separate from later runs and clears both on an explicit reset', () => {
    const first = change(change(initialProfile('fictional')!, 'start', start), 'finish', finish);
    const active = change(first, 'next', { ...start, id: 'run-2' });
    const reset = change(active, 'reset', { kind: 'reset', confirmation: 'clear-entire-profile' });
    expect(reset.focus).toEqual({ run: null, pending: [] });
    expect(reset.stamp).toEqual({ profile: 'fictional', epoch: 1, revision: 0 });
    expect(reset.receipts.map(item => item.token)).toEqual(['reset']);
    expect(isProfileState({ ...reset, focus: active.focus })).toBe(false);
    expect(planProfileMutation(reset, { expected: active.stamp, token: 'late', command: add }).kind).toBe('blocked');
    expect(change(reset, 'manual', add).data.sessions).toEqual([add.session]);
    const discarded = change(active, 'discard', { kind: 'discard-review', id: start.id, confirm: true });
    expect(discarded.focus.pending).toEqual([]);
    expect(discarded.focus.run?.id).toBe('run-2');
  });

  it('rejects unknown, incomplete, duplicated or cross-profile evidence', () => {
    const first = change(change(initialProfile('fictional')!, 'start', start), 'finish', finish);
    expect(isProfileState({ ...first, version: 3 })).toBe(false);
    expect(isProfileState({ ...first, focus: undefined })).toBe(false);
    expect(isProfileState({ ...first, focus: { run: null, pending: [...first.focus.pending, ...first.focus.pending] } })).toBe(false);
    expect(isProfileState({ ...first, stamp: { ...first.stamp, profile: 'other' } })).toBe(false);
    expect(isProfileState({ ...first, receipts: first.receipts.slice(1) })).toBe(false);
  });
});
