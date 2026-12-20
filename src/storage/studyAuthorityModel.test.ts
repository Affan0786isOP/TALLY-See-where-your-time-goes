import { describe, expect, it } from 'vitest';
import {
  confirmsAuthorityMutation, createAuthorityState, findAuthorityReceipt, isAuthorityState, planAuthorityMutation,
  type AuthorityRequest, type AuthorityState,
} from './studyAuthorityModel';

const initial = () => createAuthorityState('test-profile')!;
const source = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87', studyDate: '2026-12-19', createdAt: 1,
  subject: 'Synthetic', minutes: 1439, confidence: 4,
};
const propose = (state: AuthorityState, token: string, command: AuthorityRequest['command']) =>
  planAuthorityMutation(state, { expected: state.stamp, token, command });
function next(state: AuthorityState, token: string, command: AuthorityRequest['command']) {
  const result = propose(state, token, command);
  if (result.kind !== 'put') throw new Error(result.reason);
  return result.next;
}

describe('study authority candidate model', () => {
  it('binds a verified result to the complete intended change and all unrelated records', () => {
    const before = next(initial(), 'seed', { kind: 'add-session', session: source });
    const request: AuthorityRequest = {
      token: 'change', expected: before.stamp, command: { kind: 'edit-session', session: { ...source, minutes: 30 } },
    };
    const observed = next(before, request.token, request.command);
    expect(confirmsAuthorityMutation(before, request, structuredClone(observed))).toBe(true);
    const differentEdit = next(before, request.token, { kind: 'edit-session', session: { ...source, minutes: 31 } });
    expect(confirmsAuthorityMutation(before, request, differentEdit)).toBe(false);
    expect(confirmsAuthorityMutation(before, request, { ...observed, data: { ...observed.data, theme: 'dark' } })).toBe(false);
    const wrongChain = structuredClone(observed);
    wrongChain.receipts[0]!.token = 'another-seed';
    expect(confirmsAuthorityMutation(before, request, wrongChain)).toBe(false);
    const later = next(observed, 'later', { kind: 'set-goal', minutes: 420 });
    expect(confirmsAuthorityMutation(before, request, later)).toBe(false);
    expect(confirmsAuthorityMutation(before, request, before)).toBe(false);
  });

  it('tabs reading one revision cannot both claim the same starting state', () => {
    const before = initial();
    const after = next(before, 'winner', { kind: 'add-session', session: source });
    expect(planAuthorityMutation(after, {
      expected: before.stamp, token: 'loser', command: { kind: 'set-goal', minutes: 500 },
    })).toEqual({ kind: 'blocked', reason: 'stale' });
    expect(after.data.goalMinutes).toBe(600);
    expect(after.data.sessions).toEqual([source]);
    expect(findAuthorityReceipt(after, { token: 'winner', effect: 'add-session', before: before.stamp })).toEqual(after.receipts[0]);
    expect(findAuthorityReceipt(after, { token: 'winner', effect: 'add-session', before: after.stamp })).toBeNull();
    expect(findAuthorityReceipt(after, { token: 'winner', effect: 'set-goal', before: before.stamp })).toBeNull();
  });

  it('revalidates global invariants after a fresh command without dropping records', () => {
    const stored = next(initial(), 'initial', { kind: 'add-session', session: source });
    expect(propose(stored, 'duplicate', { kind: 'add-session', session: { ...source, minutes: 1 } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(propose(stored, 'over', {
      kind: 'add-session', session: { ...source, id: 'e145ee37-881d-4263-93f9-2af31ce54c88', minutes: 2 },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(propose(stored, 'goal', { kind: 'set-goal', minutes: 0 })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(propose(stored, 'edit', { kind: 'edit-session', session: { ...source, createdAt: 2 } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(stored.data.sessions).toEqual([source]);
  });

  it('reset bumps the epoch so a stale revision 0 does not write', () => {
    const before = initial();
    const after = next(before, 'reset', { kind: 'reset', confirmation: 'clear-study-profile' });
    expect(after.stamp).toEqual({ profile: 'test-profile', epoch: 1, revision: 0 });
    expect(planAuthorityMutation(after, {
      expected: before.stamp, token: 'old', command: { kind: 'add-session', session: source },
    })).toEqual({ kind: 'blocked', reason: 'stale' });
    expect(after.data).toEqual(initial().data);
  });

  it('keeps bounded proof metadata without suggesting a missing proof can be replayed', () => {
    let state = initial();
    for (let i = 0; i < 68; i++) state = next(state, 'operation-' + i, { kind: 'set-goal', minutes: 500 + i });
    expect(state.receipts).toHaveLength(64);
    expect(findAuthorityReceipt(state, { token: 'operation-0', effect: 'set-goal', before: initial().stamp })).toBeNull();
    expect(planAuthorityMutation(state, {
      token: 'operation-0', expected: initial().stamp, command: { kind: 'set-goal', minutes: 500 },
    })).toEqual({ kind: 'blocked', reason: 'stale' });
    expect(isAuthorityState(state)).toBe(true);
  });

  it('rejects schema changes, broken receipt chains, malformed exams, and duplicate/session extras', () => {
    const before = initial();
    const after = next(before, 'write', { kind: 'add-session', session: source });
    expect(isAuthorityState({ ...after, version: 2 })).toBe(false);
    expect(isAuthorityState({ ...after, receipts: [] })).toBe(false);
    expect(isAuthorityState({ ...after, stamp: { ...after.stamp, revision: 2 } })).toBe(false);
    expect(isAuthorityState({ ...after, data: { ...after.data, exams: new Array(1) } })).toBe(false);
    expect(isAuthorityState({ ...after, data: { ...after.data, sessions: [source, source] } })).toBe(false);
    expect(isAuthorityState({ ...after, data: { ...after.data, sessions: [{ ...source, unknown: true }] } })).toBe(false);
  });
});
