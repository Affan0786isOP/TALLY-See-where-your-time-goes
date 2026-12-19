type Uncertain = { kind: 'unavailable' } | { kind: 'ambiguous' };
type Observation<T> = { kind: 'verified'; value: T } | Uncertain;
type SlotPointer = { slot: 'a' | 'b'; undoId: string };
type Slot = SlotPointer & { createdAt: number; expiresAt: number };

export type OrdinaryUndoEvidence = {
  reset: Observation<'none' | 'pending'>;
  operation: Observation<'none' | 'import' | 'undo'>;
  pointer: Observation<SlotPointer | null>;
  slot: Observation<Slot | null>;
  /** null means a verified absence of a veto, not a failed or missing read. */
  invalidatedUndoId: Observation<string | null>;
  timer: Observation<'idle' | 'running' | 'paused'>;
  records: Observation<'match' | 'mismatch'>;
  focus: Observation<'match' | 'mismatch'>;
  now: number;
};

type EvidenceField = Exclude<keyof OrdinaryUndoEvidence, 'now'>;
type BlockReason = 'reset-pending' | 'no-active-undo' | 'slot-missing' | 'slot-mismatch' | 'invalidated'
  | 'invalid-time' | 'clock-before-creation' | 'expired' | 'timer-in-use' | 'records-changed' | 'focus-changed';

type Decision =
  | { kind: 'eligible-candidate' }
  | { kind: 'blocked'; reason: BlockReason; slotPolicy: 'not-evaluated' }
  | { kind: 'blocked'; reason: 'operation-pending'; operation: 'import' | 'undo'; slotPolicy: 'retain-pending-slot' }
  | {
    kind: 'blocked';
    reason: 'evidence-unavailable' | 'evidence-ambiguous';
    evidence: EvidenceField;
    slotPolicy: 'preserve-uncertain-slots';
  };

const block = (reason: BlockReason): Decision => ({ kind: 'blocked', reason, slotPolicy: 'not-evaluated' });
const uncertain = (evidence: EvidenceField, observation: Uncertain): Decision => ({
  kind: 'blocked',
  reason: observation.kind === 'unavailable' ? 'evidence-unavailable' : 'evidence-ambiguous',
  evidence,
  slotPolicy: 'preserve-uncertain-slots',
});

/**
 * Check ordinary Undo evidence only. This does not establish an exclusive
 * lock, verify snapshots or hashes, permit guarded rollback, resume a pending
 * operation, or decide that any slot can be deleted. A writer must recheck
 * verified observations under coordination before it may perform a write.
 */
export function evaluateOrdinaryUndo(evidence: OrdinaryUndoEvidence): Decision {
  const { reset, operation, pointer, slot, invalidatedUndoId, timer, records, focus, now } = evidence;
  if (reset.kind !== 'verified') return uncertain('reset', reset);
  if (reset.value === 'pending') return block('reset-pending');

  if (operation.kind !== 'verified') return uncertain('operation', operation);
  if (operation.value !== 'none') {
    return { kind: 'blocked', reason: 'operation-pending', operation: operation.value, slotPolicy: 'retain-pending-slot' };
  }

  if (pointer.kind !== 'verified') return uncertain('pointer', pointer);
  const active = pointer.value;
  if (active === null) return block('no-active-undo');

  if (slot.kind !== 'verified') return uncertain('slot', slot);
  const saved = slot.value;
  if (saved === null) return block('slot-missing');
  if (active.slot !== saved.slot || active.undoId !== saved.undoId || active.undoId.trim() === '') return block('slot-mismatch');

  if (invalidatedUndoId.kind !== 'verified') return uncertain('invalidatedUndoId', invalidatedUndoId);
  if (invalidatedUndoId.value === active.undoId) return block('invalidated');

  const { createdAt, expiresAt } = saved;
  if (![now, createdAt, expiresAt].every(Number.isSafeInteger)
    || now < 0 || createdAt < 0 || expiresAt <= createdAt) return block('invalid-time');
  if (now < createdAt) return block('clock-before-creation');
  if (now >= expiresAt) return block('expired');

  if (timer.kind !== 'verified') return uncertain('timer', timer);
  if (timer.value !== 'idle') return block('timer-in-use');

  if (records.kind !== 'verified') return uncertain('records', records);
  if (records.value !== 'match') return block('records-changed');
  if (focus.kind !== 'verified') return uncertain('focus', focus);
  if (focus.value !== 'match') return block('focus-changed');

  return { kind: 'eligible-candidate' };
}
