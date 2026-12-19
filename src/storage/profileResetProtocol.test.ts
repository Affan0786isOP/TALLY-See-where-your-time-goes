import { describe, expect, it } from 'vitest';
import {
  assessProfileReset, canApplyResetClear, gateProfileMutation, isProfileResetMarker,
  planProfileReset, readResetConfirmation, resetTargets,
  type ProfileResetMarker, type ResetObservations, type ResetStoreVersions, type ResetTarget, type StoreObservation,
} from './profileResetProtocol';

const starting = { profile: 'synthetic-profile', epoch: 0, revision: 41 };
const ending = { profile: starting.profile, epoch: 1, revision: 0 };
const token = 'reset-attempt';
const proof = { token, stamp: ending };
type Cell = { version: ResetStoreVersions[ResetTarget]; payload: unknown };
type Clear = Extract<ReturnType<typeof assessProfileReset>, { kind: 'clear-store' }>;
type Finalize = Extract<ReturnType<typeof assessProfileReset>, { kind: 'persist-final' }>;

function forTargets<T>(factory: (target: ResetTarget) => T) {
  return Object.fromEntries(resetTargets.map(target => [target, factory(target)])) as Record<ResetTarget, T>;
}

/** Synthetic durable cells, JSON checkpoints, and deterministic fault points.
 * This harness verifies state-machine recovery, not real cross-store atomicity. */
function initialDisk() {
  const raw: { marker: unknown; cells: Record<ResetTarget, Cell>; counts: Record<ResetTarget, number> } = {
    marker: { version: 1, phase: 'ready', stamp: starting, lastReset: null } satisfies ProfileResetMarker,
    cells: forTargets(target => ({
      version: {
        profile: starting.profile, epoch: starting.epoch, stamp: 'seed-' + target,
        contents: target === 'undo' ? 'empty' : 'contains-data', resetToken: null,
      },
      payload: target === 'study' ? { sessions: [{ minutes: 45 }], goalMinutes: 720, exams: ['synthetic exam'], theme: 'dark' }
        : target === 'focus' ? { run: 'synthetic running timer', review: 'synthetic pending review' }
        : target === 'recovery' ? { backup: 'synthetic recovery bytes' } : null,
    })),
    counts: forTargets(() => 0),
  };
  return raw;
}
type Disk = ReturnType<typeof initialDisk>;
function observe(d: Disk, unavailable?: ResetTarget): ResetObservations {
  return forTargets<StoreObservation>(target => target === unavailable
    ? { kind: 'unavailable' } : { kind: 'verified', version: { ...d.cells[target].version } });
}
function request(d: Disk) {
  return { token, expected: starting, confirmation: 'clear-entire-profile' as const,
    reviewed: forTargets(target => ({ ...d.cells[target].version })) };
}
function start(d: Disk) {
  const plan = planProfileReset(d.marker, request(d), observe(d));
  if (plan.kind !== 'persist-intent') throw new Error(plan.reason);
  return plan;
}
function apply(d: Disk, action: Clear, fault?: 'abort-before-commit') {
  expect(canApplyResetClear(d.marker, action, observe(d)[action.target])).toBe(true);
  if (fault) return;
  // Simulate atomic payload removal and receipt inside its own store.
  d.cells[action.target] = { version: { ...action.cleared }, payload: null };
  d.counts[action.target] += 1;
}
function requireClear(d: Disk): Clear {
  const action = assessProfileReset(d.marker, observe(d));
  if (action.kind !== 'clear-store') throw new Error(action.kind);
  return action;
}
function requireFinal(d: Disk): Finalize {
  const action = assessProfileReset(d.marker, observe(d));
  if (action.kind !== 'persist-final') throw new Error(action.kind);
  return action;
}
function restart(d: Disk): Disk { return JSON.parse(JSON.stringify(d)) as Disk; }

describe('durable whole-profile reset protocol candidate', () => {
  it('requires persisted confirmation and fences old writes only once pending is durable', () => {
    const d = initialDisk();
    const proposed = start(d);
    expect(assessProfileReset(d.marker, observe(d))).toEqual({ kind: 'blocked', reason: 'not-pending', proven: [] });
    expect(gateProfileMutation(d.marker, starting)).toEqual({ kind: 'eligible' });
    const fromProposal = assessProfileReset(proposed.next, observe(d));
    if (fromProposal.kind !== 'clear-store') throw new Error(fromProposal.kind);
    expect(canApplyResetClear(d.marker, fromProposal, observe(d).study)).toBe(false);
    expect(d.counts).toEqual(forTargets(() => 0));
    d.marker = proposed.next;
    expect(gateProfileMutation(d.marker, starting)).toEqual({ kind: 'blocked', reason: 'reset-pending' });
    expect(gateProfileMutation(d.marker, ending)).toEqual({ kind: 'blocked', reason: 'reset-pending' });
    expect(readResetConfirmation(d.marker, proof)).toBe(false);
  });

  it.each([0, 1, 2, 3, 4])('resumes after committed store %i without replaying proved clears', committed => {
    let d = initialDisk();
    d.marker = start(d).next;
    for (let i = 0; i < committed; i++) apply(d, requireClear(d));
    d = restart(d);
    expect(readResetConfirmation(d.marker, proof)).toBe(false);
    expect(gateProfileMutation(d.marker, starting)).toEqual({ kind: 'blocked', reason: 'reset-pending' });
    for (let i = committed; i < resetTargets.length; i++) {
      const next = requireClear(d);
      expect(next.proven).toHaveLength(i);
      apply(d, next);
    }
    const final = requireFinal(d);
    expect(final.proven).toEqual(resetTargets);
    expect(d.counts).toEqual(forTargets(() => 1));
    expect(resetTargets.every(target => d.cells[target].payload === null)).toBe(true);
    // A coordinator put request is not yet a persisted confirmation.
    expect(readResetConfirmation(d.marker, proof)).toBe(false);
    d.marker = final.next;
    d = restart(d);
    expect(readResetConfirmation(d.marker, proof)).toBe(true);
    expect(gateProfileMutation(d.marker, starting)).toEqual({ kind: 'blocked', reason: 'stale-writer' });
    expect(gateProfileMutation(d.marker, ending)).toEqual({ kind: 'eligible' });
    expect(JSON.stringify(d.marker)).not.toContain('synthetic exam');
  });

  it('does not infer a commit after abort; exact preimage allows only the persisted intent to resume', () => {
    let d = initialDisk();
    d.marker = start(d).next;
    const first = requireClear(d);
    apply(d, first, 'abort-before-commit');
    d = restart(d);
    expect(requireClear(d)).toEqual(first);
    expect(d.counts.study).toBe(0);
    apply(d, first);
    expect(canApplyResetClear(d.marker, first, observe(d).study)).toBe(false);
    expect(requireClear(d).target).toBe('focus');
  });

  it('reports partial but stops if a remaining store is unavailable or bytes drift', () => {
    let d = initialDisk();
    d.marker = start(d).next;
    apply(d, requireClear(d));
    d = restart(d);
    expect(assessProfileReset(d.marker, observe(d, 'focus')))
      .toEqual({ kind: 'blocked', reason: 'store-unknown', target: 'focus', proven: ['study'] });
    d.cells.undo.version.stamp = 'changed-by-another-client';
    expect(assessProfileReset(d.marker, observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-changed', target: 'undo', proven: ['study'] });
    expect(readResetConfirmation(d.marker, proof)).toBe(false);
    expect(d.cells.focus.payload).not.toBeNull();
    expect(d.cells.recovery.payload).not.toBeNull();
  });

  it('rejects a changed reset confirmation and unavailable, foreign, or missing authority', () => {
    const d = initialDisk();
    const confirmation = request(d);
    d.cells.focus.version.stamp = 'new-timer';
    expect(planProfileReset(d.marker, confirmation, observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-changed', target: 'focus' });
    expect(planProfileReset(d.marker, request(d), observe(d, 'undo')))
      .toEqual({ kind: 'blocked', reason: 'store-unknown', target: 'undo' });
    d.cells.focus.version.profile = 'foreign-profile';
    expect(planProfileReset(d.marker, request(d), observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-changed', target: 'focus' });
    expect(gateProfileMutation(undefined, starting)).toEqual({ kind: 'blocked', reason: 'unknown-marker' });
    expect(gateProfileMutation({ version: 42 }, starting)).toEqual({ kind: 'blocked', reason: 'unknown-marker' });
  });

  it('never accepts a naked absence, a wrong tombstone, or a residual payload as a verified clear', () => {
    const d = initialDisk();
    d.marker = start(d).next;
    const action = requireClear(d);
    const bytesLost = { ...action.cleared, resetToken: null };
    d.cells.study = { version: bytesLost, payload: null };
    expect(assessProfileReset(d.marker, observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-changed', target: 'study', proven: [] });
    d.cells.study = { version: { ...action.cleared, stamp: 'other', resetToken: 'other' }, payload: null };
    expect(assessProfileReset(d.marker, observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-changed', target: 'study', proven: [] });
    d.cells.study = { version: { ...action.cleared, contents: 'contains-data' }, payload: 'synthetic stale data' };
    expect(assessProfileReset(d.marker, observe(d)))
      .toEqual({ kind: 'blocked', reason: 'store-unknown', target: 'study', proven: [] });
  });

  it('rejects a tampered marker and a foreign or changed compare-and-set action', () => {
    const d = initialDisk();
    const pending = start(d).next;
    expect(isProfileResetMarker({ ...pending, after: starting })).toBe(false);
    expect(isProfileResetMarker({ ...pending, preimages: { study: pending.preimages.study } })).toBe(false);
    d.marker = pending;
    const action = requireClear(d);
    expect(canApplyResetClear(d.marker, { ...action, token: 'foreign' }, observe(d).study)).toBe(false);
    expect(canApplyResetClear(d.marker, { ...action, cleared: { ...action.cleared, stamp: 'wrong' } }, observe(d).study)).toBe(false);
    expect(canApplyResetClear(d.marker, action, { kind: 'unknown' })).toBe(false);
  });
});
