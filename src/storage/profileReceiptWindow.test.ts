import { expect, it } from 'vitest';
import { initialProfile, isProfileState, planProfileMutation, type ProfileRequest, type ProfileState } from './profileModel';
import { maxProofs } from './studyAuthorityModel';

function apply(state: ProfileState, request: ProfileRequest): ProfileState {
  const result = planProfileMutation(state, request);
  if (result.kind !== 'put') throw new Error(`${request.token} was blocked (${result.reason})`);
  expect(result.receipt).toEqual({ token: request.token, effect: request.command.kind, before: state.stamp, after: result.next.stamp });
  return result.next;
}

function writeGoals(state: ProfileState, prefix: string, count: number): ProfileState {
  for (let i = 1; i <= count; i++) {
    state = apply(state, {
      token: `${prefix}-${i}`, expected: state.stamp, command: { kind: 'set-goal', minutes: 600 + i },
    });
  }
  return state;
}

function reload(state: ProfileState): ProfileState {
  const parsed: unknown = JSON.parse(JSON.stringify(state));
  if (!isProfileState(parsed)) throw new Error('Persisted profile did not validate');
  expect(parsed).toEqual(state);
  return parsed;
}

it('keeps the newest contiguous receipts and refuses an original request after its receipt is evicted', () => {
  const start = initialProfile('fictional')!;
  const original: ProfileRequest = { token: 'original', expected: start.stamp, command: { kind: 'set-theme', theme: 'dark' } };
  const atCapacity = writeGoals(apply(start, original), 'goal', maxProofs - 1);
  expect(atCapacity.receipts).toHaveLength(maxProofs);
  expect(atCapacity.receipts[0]?.token).toBe(original.token);
  expect(planProfileMutation(atCapacity, { ...original, expected: atCapacity.stamp }))
    .toEqual({ kind: 'blocked', reason: 'duplicate-token' });

  const evicted = reload(apply(atCapacity, {
    token: 'next', expected: atCapacity.stamp, command: { kind: 'set-theme', theme: 'light' },
  }));
  expect(evicted.receipts.slice(0, -1)).toEqual(atCapacity.receipts.slice(1));
  expect(planProfileMutation(evicted, original)).toEqual({ kind: 'blocked', reason: 'stale' });

  const extended = reload(writeGoals(evicted, 'another-goal', maxProofs + 2));
  expect(extended.receipts.map(receipt => receipt.token))
    .toEqual(Array.from({ length: maxProofs }, (_, index) => `another-goal-${index + 3}`));
  extended.receipts.forEach((receipt, index) => {
    expect(receipt.after).toEqual(extended.receipts[index + 1]?.before ?? extended.stamp);
  });
  expect(isProfileState({ ...extended, receipts: extended.receipts.slice(1) })).toBe(false);
  expect(planProfileMutation(extended, original)).toEqual({ kind: 'blocked', reason: 'stale' });
});

it('continues from the reset epoch across reload and eviction of the reset receipt', () => {
  const start = initialProfile('fictional')!;
  const first = writeGoals(start, 'before-reset', 1);
  const original: ProfileRequest = { token: 'old-theme', expected: first.stamp, command: { kind: 'set-theme', theme: 'dark' } };
  const beforeReset = writeGoals(apply(first, original), 'older-goal', maxProofs);
  const resetRequest: ProfileRequest = {
    token: 'reset', expected: beforeReset.stamp, command: { kind: 'reset', confirmation: 'clear-entire-profile' },
  };
  const reset = reload(apply(beforeReset, resetRequest));
  expect(reset.stamp).toEqual({ profile: 'fictional', epoch: 1, revision: 0 });
  expect(reset.receipts).toEqual([{ token: 'reset', effect: 'reset', before: beforeReset.stamp, after: reset.stamp }]);
  expect(reset.data).toEqual(start.data);

  const firstWrite = reload(writeGoals(reset, 'post-reset-first', 1));
  expect(firstWrite.stamp.revision).toBe(original.expected.revision);
  expect(firstWrite.receipts[1]?.before).toEqual(reset.stamp);
  expect(planProfileMutation(firstWrite, original)).toEqual({ kind: 'blocked', reason: 'stale' });

  const atCapacity = reload(writeGoals(firstWrite, 'post-reset', maxProofs - 2));
  expect(atCapacity.receipts).toHaveLength(maxProofs);
  expect(atCapacity.receipts[0]).toEqual(reset.receipts[0]);
  const evicted = reload(writeGoals(atCapacity, 'continued', 1));
  expect(evicted.receipts.slice(0, -1)).toEqual(atCapacity.receipts.slice(1));
  expect(evicted.receipts[0]?.before).toEqual(reset.stamp);
  expect(evicted.stamp).toEqual({ ...reset.stamp, revision: maxProofs });
  expect(planProfileMutation(evicted, resetRequest)).toEqual({ kind: 'blocked', reason: 'stale' });
});
