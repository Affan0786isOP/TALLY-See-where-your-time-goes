type Uncertain = { kind: 'unavailable' } | { kind: 'ambiguous' };
type Observation<T> = { kind: 'verified'; value: T } | Uncertain;
type StoredStamp = { kind: 'absent' } | { kind: 'present'; stamp: string };
type RestoreIntent = { requestId: string; sourceStamp: string };
type TimerStamp = { mode: 'idle'; stamp: string } | { mode: 'running' | 'paused' };

export type VerifiedRestorePreview = {
  intent: RestoreIntent;
  primary: StoredStamp;
  focus: StoredStamp;
  recovery: StoredStamp;
  idleTimerStamp: string;
};

export type FreshRestoreObservations = {
  reset: Observation<'none' | 'pending'>;
  operation: Observation<'none' | 'import' | 'undo'>;
  timer: Observation<TimerStamp>;
  intent: Observation<RestoreIntent>;
  primary: Observation<StoredStamp>;
  focus: Observation<StoredStamp>;
  recovery: Observation<StoredStamp>;
};

type BlockReason =
  | 'reset-pending'
  | 'operation-pending'
  | 'timer-in-use'
  | 'request-superseded'
  | 'source-changed'
  | 'primary-changed'
  | 'focus-changed'
  | 'timer-changed'
  | 'recovery-changed';

type Decision =
  | { kind: 'matching-candidate' }
  | { kind: 'blocked'; reason: BlockReason }
  | { kind: 'blocked'; reason: 'evidence-unavailable' | 'evidence-ambiguous'; evidence: keyof FreshRestoreObservations };

const block = (reason: BlockReason): Decision => ({ kind: 'blocked', reason });
const uncertain = (evidence: keyof FreshRestoreObservations, value: Uncertain): Decision => ({
  kind: 'blocked', reason: value.kind === 'unavailable' ? 'evidence-unavailable' : 'evidence-ambiguous', evidence,
});

const sameStored = (preview: StoredStamp, current: StoredStamp) => preview.kind === 'absent'
  ? current.kind === 'absent'
  : current.kind === 'present' && preview.stamp === current.stamp;

/**
 * Match a verified restore preview against freshly observed state. Stamps are
 * opaque and must cover the relevant state as decided by the coordinated
 * caller. Equality is not a lock, validation, transition tracker, or authority
 * to write. A storage read failure cannot be represented as verified absence.
 */
export function evaluateRestorePreviewFreshness(
  preview: VerifiedRestorePreview, observed: FreshRestoreObservations,
): Decision {
  const { reset, operation, timer, intent, primary, focus, recovery } = observed;
  if (reset.kind !== 'verified') return uncertain('reset', reset);
  if (reset.value === 'pending') return block('reset-pending');
  if (operation.kind !== 'verified') return uncertain('operation', operation);
  if (operation.value !== 'none') return block('operation-pending');
  if (timer.kind !== 'verified') return uncertain('timer', timer);
  if (timer.value.mode !== 'idle') return block('timer-in-use');

  if (intent.kind !== 'verified') return uncertain('intent', intent);
  if (preview.intent.requestId !== intent.value.requestId) return block('request-superseded');
  if (preview.intent.sourceStamp !== intent.value.sourceStamp) return block('source-changed');

  if (primary.kind !== 'verified') return uncertain('primary', primary);
  if (!sameStored(preview.primary, primary.value)) return block('primary-changed');
  if (focus.kind !== 'verified') return uncertain('focus', focus);
  if (!sameStored(preview.focus, focus.value)) return block('focus-changed');
  if (preview.idleTimerStamp !== timer.value.stamp) return block('timer-changed');
  if (recovery.kind !== 'verified') return uncertain('recovery', recovery);
  if (!sameStored(preview.recovery, recovery.value)) return block('recovery-changed');

  return { kind: 'matching-candidate' };
}
