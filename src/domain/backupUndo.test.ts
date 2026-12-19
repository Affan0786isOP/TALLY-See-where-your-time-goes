import { describe, expect, it } from 'vitest';
import { evaluateOrdinaryUndo, type OrdinaryUndoEvidence } from './backupUndo';

const verified = <T>(value: T) => ({ kind: 'verified', value }) as const;
const pointer = { slot: 'a', undoId: 'fictional-active' } as const;
const slot = { ...pointer, createdAt: 1_000, expiresAt: 2_000 };
const baseline: OrdinaryUndoEvidence = {
  reset: verified('none'),
  operation: verified('none'),
  pointer: verified(pointer),
  slot: verified(slot),
  invalidatedUndoId: verified(null),
  timer: verified('idle'),
  records: verified('match'),
  focus: verified('match'),
  now: 1_500,
};

const check = (changes: Partial<OrdinaryUndoEvidence> = {}) => evaluateOrdinaryUndo({ ...baseline, ...changes });

describe('ordinary Undo preflight', () => {
  it('returns only a candidate for a verified, unchanged state and accepts both ends of the valid range', () => {
    for (const now of [slot.createdAt, baseline.now, slot.expiresAt - 1]) {
      expect(check({ now })).toEqual({ kind: 'eligible-candidate' });
    }
    expect(check({ invalidatedUndoId: verified('other-id') })).toEqual({ kind: 'eligible-candidate' });
  });

  it('gives reset priority over recovery, invalidation and expiry', () => {
    expect(check({
      reset: verified('pending'), operation: verified('undo'), invalidatedUndoId: verified(pointer.undoId), now: slot.expiresAt,
    })).toEqual({ kind: 'blocked', reason: 'reset-pending', slotPolicy: 'not-evaluated' });
  });

  it.each(['import', 'undo'] as const)('retains a pending %s operation slot, before and after expiry', (operation) => {
    const blocked = { kind: 'blocked', reason: 'operation-pending', operation, slotPolicy: 'retain-pending-slot' };
    expect(check({ operation: verified(operation) })).toEqual(blocked);
    expect(check({
      operation: verified(operation), now: slot.expiresAt, pointer: { kind: 'unavailable' },
    })).toEqual(blocked);
  });

  it('refuses a clock rollback and refuses the exact expiration boundary', () => {
    expect(check({ now: slot.createdAt - 1 })).toMatchObject({ kind: 'blocked', reason: 'clock-before-creation' });
    for (const now of [slot.expiresAt, slot.expiresAt + 1]) {
      expect(check({ now })).toMatchObject({ kind: 'blocked', reason: 'expired' });
    }
  });

  it('fails closed for impossible, nonfinite and fractional time evidence, without recomputing the original deadline', () => {
    expect(check({ now: Number.NaN })).toMatchObject({ kind: 'blocked', reason: 'invalid-time' });
    expect(check({ now: 1_001.5 })).toMatchObject({ kind: 'blocked', reason: 'invalid-time' });
    expect(check({ slot: verified({ ...slot, expiresAt: Infinity }) })).toMatchObject({ kind: 'blocked', reason: 'invalid-time' });
    expect(check({ slot: verified({ ...slot, expiresAt: slot.createdAt }) })).toMatchObject({ kind: 'blocked', reason: 'invalid-time' });
  });

  it('distinguishes known absence from mismatched identities, and rejects a matching invalidation even when values match', () => {
    expect(check({ pointer: verified(null) })).toMatchObject({ kind: 'blocked', reason: 'no-active-undo' });
    expect(check({ slot: verified(null) })).toMatchObject({ kind: 'blocked', reason: 'slot-missing' });
    expect(check({ slot: verified({ ...slot, slot: 'b' }) })).toMatchObject({ kind: 'blocked', reason: 'slot-mismatch' });
    expect(check({ slot: verified({ ...slot, undoId: 'another' }) })).toMatchObject({ kind: 'blocked', reason: 'slot-mismatch' });
    expect(check({ invalidatedUndoId: verified(pointer.undoId) })).toMatchObject({ kind: 'blocked', reason: 'invalidated' });
  });

  it.each(['running', 'paused'] as const)('blocks Undo during a %s timer', (timer) => {
    expect(check({ timer: verified(timer) })).toMatchObject({ kind: 'blocked', reason: 'timer-in-use' });
  });

  it('blocks changed primary and Focus business values independently', () => {
    expect(check({ records: verified('mismatch') })).toMatchObject({ kind: 'blocked', reason: 'records-changed' });
    expect(check({ focus: verified('mismatch') })).toMatchObject({ kind: 'blocked', reason: 'focus-changed' });
  });

  it.each(['reset', 'operation', 'pointer', 'slot', 'invalidatedUndoId', 'timer', 'records', 'focus'] as const)(
    'never treats failed or ambiguous %s evidence as clean or absent', (evidence) => {
      for (const kind of ['unavailable', 'ambiguous'] as const) {
        expect(check({ [evidence]: { kind } })).toEqual({
          kind: 'blocked', reason: `evidence-${kind}`, evidence, slotPolicy: 'preserve-uncertain-slots',
        });
      }
    },
  );
});
