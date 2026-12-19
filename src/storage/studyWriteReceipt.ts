// Prototype only. These functions perform no browser/storage calls. An adapter
// would need to persist reservations atomically, hold a shared writer gate
// across each operation, and report real transaction completion before calling
// the acknowledgement step. Old builds that ignore the protocol are not fenced.
type Stamp = { generation: string; revision: number; fingerprint: string };
type ReadyReceipt = Stamp & { version: 1; kind: 'ready'; writeToken: string | null };
type PendingReceipt = Stamp & { version: 1; kind: 'pending'; nextFingerprint: string; writeToken: string };
export type StudyWriteReceipt = ReadyReceipt | PendingReceipt;
export type StudyObservation = { kind: 'read'; fingerprint: string } | { kind: 'unavailable' };

type BlockReason =
  | 'receipt-unavailable' | 'unreadable-receipt' | 'receipt-pending' | 'not-pending'
  | 'storage-unavailable' | 'stale-draft' | 'fingerprint-mismatch' | 'wrong-token'
  | 'invalid-proposal' | 'revision-exhausted' | 'not-committed';
type Blocked = { kind: 'blocked'; reason: BlockReason };
const blocked = (reason: BlockReason): Blocked => ({ kind: 'blocked', reason });

type ReservationRequest = {
  expected: Stamp;
  observation: StudyObservation;
  nextFingerprint: string;
  writeToken: string;
};

export type PendingWriteProof = {
  expectedFinal: Stamp & { writeToken: string };
};

function opaque(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 256;
}

function readReceipt(raw: unknown): StudyWriteReceipt | Blocked {
  if (raw == null) return blocked('receipt-unavailable');
  if (typeof raw !== 'object' || Array.isArray(raw)) return blocked('unreadable-receipt');
  const record = raw as Record<string, unknown>;
  if (!Object.hasOwn(record, 'kind') || !Object.hasOwn(record, 'version')
      || record.version !== 1 || (record.kind !== 'ready' && record.kind !== 'pending')) {
    return blocked('unreadable-receipt');
  }
  const fields = ['version', 'kind', 'generation', 'revision', 'fingerprint', 'writeToken'];
  if (record.kind === 'pending') fields.push('nextFingerprint');
  if (Reflect.ownKeys(record).length !== fields.length || !fields.every((key) => Object.hasOwn(record, key))) {
    return blocked('unreadable-receipt');
  }
  const { version, generation, revision, fingerprint, kind, writeToken } = record;
  // Construct known version-1 fields only; never normalize an invalid record.
  if (!opaque(generation) || typeof revision !== 'number' || !Number.isSafeInteger(revision)
      || revision < 0 || !opaque(fingerprint)) return blocked('unreadable-receipt');
  const stamp = { version, generation, revision, fingerprint } as const;
  if (kind === 'ready') {
    if ((revision === 0 && writeToken !== null) || (revision > 0 && !opaque(writeToken))) {
      return blocked('unreadable-receipt');
    }
    return { kind, ...stamp, writeToken: writeToken as string | null };
  }
  if (kind === 'pending' && opaque(writeToken) && opaque(record.nextFingerprint)
      && record.nextFingerprint !== fingerprint && revision < Number.MAX_SAFE_INTEGER) {
    return { kind, ...stamp, nextFingerprint: record.nextFingerprint, writeToken };
  }
  return blocked('unreadable-receipt');
}

function compareObservation(observation: StudyObservation, expected: string): Blocked | undefined {
  if (observation.kind !== 'read') return blocked('storage-unavailable');
  if (observation.fingerprint !== expected) return blocked('fingerprint-mismatch');
}

function sameStamp(a: Stamp, b: Stamp) {
  return a.generation === b.generation && a.revision === b.revision && a.fingerprint === b.fingerprint;
}

/** Run against the authoritative receipt inside the reservation transaction.
 * This only proposes the reservation; do not write primary until it is durable. */
export function reserveStudyWrite(
  receipt: unknown,
  request: ReservationRequest,
): Blocked | { kind: 'reserve'; next: PendingReceipt } {
  const current = readReceipt(receipt);
  if (current.kind === 'blocked') return current;
  if (current.kind === 'pending') return blocked('receipt-pending');
  if (!sameStamp(current, request.expected)) return blocked('stale-draft');
  const mismatch = compareObservation(request.observation, current.fingerprint);
  if (mismatch) return mismatch;
  if (!opaque(request.writeToken) || request.writeToken === current.writeToken
      || !opaque(request.nextFingerprint) || request.nextFingerprint === current.fingerprint) {
    return blocked('invalid-proposal');
  }
  if (current.revision === Number.MAX_SAFE_INTEGER) return blocked('revision-exhausted');
  return {
    kind: 'reserve',
    next: {
      version: 1, kind: 'pending', generation: current.generation, revision: current.revision,
      fingerprint: current.fingerprint, nextFingerprint: request.nextFingerprint,
      writeToken: request.writeToken,
    },
  };
}

/** Only for the original live operation after its primary write. No recovery,
 * automatic replays, or abort-on-preimage path is provided by this prototype. */
export function finalizeStudyWrite(
  receipt: unknown,
  writeToken: string,
  observation: StudyObservation,
): Blocked | { kind: 'finalize'; next: ReadyReceipt; proof: PendingWriteProof } {
  const current = readReceipt(receipt);
  if (current.kind === 'blocked') return current;
  if (current.kind !== 'pending') return blocked('not-pending');
  if (current.writeToken !== writeToken) return blocked('wrong-token');
  const mismatch = compareObservation(observation, current.nextFingerprint);
  if (mismatch) return mismatch;
  const expectedFinal = {
    generation: current.generation, revision: current.revision + 1,
    fingerprint: current.nextFingerprint, writeToken,
  };
  return { kind: 'finalize', next: { version: 1, kind: 'ready', ...expectedFinal }, proof: { expectedFinal } };
}

type ReceiptCommit =
  | { kind: 'committed'; receipt: unknown }
  | { kind: 'uncertain' };

/** The caller must wait for transaction completion, not request success.
 * Even a matching receipt cannot promise safety against legacy writers. */
export function acknowledgeStudyWrite(
  proof: PendingWriteProof,
  commit: ReceiptCommit,
  observation: StudyObservation,
): Blocked | { kind: 'acknowledged'; stamp: Stamp } {
  if (commit.kind !== 'committed') return blocked('not-committed');
  const current = readReceipt(commit.receipt);
  if (current.kind === 'blocked') return current;
  if (current.kind === 'pending') return blocked('receipt-pending');
  if (current.writeToken !== proof.expectedFinal.writeToken) return blocked('wrong-token');
  if (!sameStamp(current, proof.expectedFinal)) return blocked('stale-draft');
  const mismatch = compareObservation(observation, current.fingerprint);
  if (mismatch) return mismatch;
  const { generation, revision, fingerprint } = current;
  return { kind: 'acknowledged', stamp: { generation, revision, fingerprint } };
}
