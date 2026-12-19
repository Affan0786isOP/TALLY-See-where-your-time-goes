import { describe, expect, it } from 'vitest';
import { initialProfile, planProfileMutation } from './profileModel';
import { profileRescueText } from './profileRescue';

const record = { version: 2, stamp: { profile: 'fictional' }, data: { sessions: ['Broken', null] } };

describe('profile rescue text', () => {
  it('retains damaged fields without projecting them into a valid profile', () => {
    expect(profileRescueText(record, 'fictional')).toBe(JSON.stringify(record));
    expect(profileRescueText(record, 'different')).toBeNull();
    expect(profileRescueText({ ...record, version: 3 }, 'fictional')).toBeNull();
    expect(profileRescueText({ ...record, stamp: null }, 'fictional')).toBeNull();
  });

  it('refuses values that would silently lose information during JSON encoding', () => {
    const cyclic: unknown[] = [];
    cyclic.push(cyclic);
    for (const data of [cyclic, [undefined], NaN, Infinity, -0, new Date(), new Map(), new Array(2)]) {
      expect(profileRescueText({ ...record, data }, 'fictional')).toBeNull();
    }
  });
});

it('can rescue damaged study data after IndexedDB preserves shared receipt stamps', () => {
  const initial = initialProfile('fictional')!;
  const result = planProfileMutation(initial, {
    token: 'first', expected: initial.stamp, command: { kind: 'set-goal', minutes: 480 },
  });
  if (result.kind !== 'put') throw Error(result.reason);
  const damaged = structuredClone(result.next);
  expect(damaged.stamp).toBe(damaged.receipts[0]?.after);
  const broken = { ...damaged, data: { ...damaged.data, goalMinutes: 'broken' } };
  expect(profileRescueText(broken, 'fictional')).toBe(JSON.stringify(broken));
  expect(profileRescueText(broken, 'different')).toBeNull();
});
