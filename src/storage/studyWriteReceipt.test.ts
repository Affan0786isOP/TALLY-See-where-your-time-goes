import { describe, expect, it } from 'vitest';
import {
  acknowledgeStudyWrite, finalizeStudyWrite, reserveStudyWrite,
  type StudyObservation, type StudyWriteReceipt,
} from './studyWriteReceipt';

const initial = {
  version: 1, kind: 'ready', generation: 'original', revision: 0, fingerprint: 'old:exact', writeToken: null,
} as const satisfies StudyWriteReceipt;
const observe = (fingerprint: string): StudyObservation => ({ kind: 'read', fingerprint });
const old = observe('old:exact');
const written = observe('new:exact');
const unavailable = { kind: 'unavailable' } as const;

const request = { expected: initial, observation: old, nextFingerprint: 'new:exact', writeToken: 'attempt-A' };
function reservation() {
  const result = reserveStudyWrite(initial, request);
  if (result.kind !== 'reserve') throw new Error('Expected the fixture to reserve.');
  return result.next;
}
function finalization() {
  const result = finalizeStudyWrite(reservation(), 'attempt-A', written);
  if (result.kind !== 'finalize') throw new Error('Expected the fixture to finalize.');
  return result;
}

describe('isolated study-write receipt', () => {
  it('proposes an exact reservation and final receipt before acknowledging a committed write', () => {
    const pending = reservation();
    expect(pending).toEqual({
      version: 1, kind: 'pending', generation: 'original', revision: 0, fingerprint: 'old:exact',
      nextFingerprint: 'new:exact', writeToken: 'attempt-A',
    });
    const { next, proof } = finalization();
    expect(next).toEqual({
      version: 1, kind: 'ready', generation: 'original', revision: 1, fingerprint: 'new:exact', writeToken: 'attempt-A',
    });
    expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: next }, written)).toEqual({
      kind: 'acknowledged', stamp: { generation: 'original', revision: 1, fingerprint: 'new:exact' },
    });
    expect(initial.revision).toBe(0);
    expect(pending.revision).toBe(0);
  });

  it('rejects a queued second tab even when its cached primary and UI stamp agree with each other', () => {
    const { next } = finalization();
    expect(reserveStudyWrite(next, { ...request, writeToken: 'attempt-B' }))
      .toEqual({ kind: 'blocked', reason: 'stale-draft' });
    expect(reserveStudyWrite(next, { ...request, expected: next, writeToken: 'attempt-B' }))
      .toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    expect(reserveStudyWrite(next, {
      expected: next, observation: written, nextFingerprint: 'next:exact', writeToken: 'attempt-B',
    })).toMatchObject({ kind: 'reserve', next: { revision: 1, fingerprint: 'new:exact' } });
  });

  it('never treats a pending receipt as empty, ready, or safe to abort based on either image', () => {
    const pending = reservation();
    for (const observation of [old, written, unavailable]) {
      expect(reserveStudyWrite(pending, { ...request, observation, writeToken: 'attempt-B' }))
        .toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    }
    expect(finalizeStudyWrite(pending, 'attempt-A', old)).toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    expect(finalizeStudyWrite(pending, 'attempt-A', unavailable)).toEqual({ kind: 'blocked', reason: 'storage-unavailable' });
    expect(pending).toEqual(reservation());
  });

  it('rejects a wrong token at finalization or acknowledgement', () => {
    expect(finalizeStudyWrite(reservation(), 'attempt-B', written)).toEqual({ kind: 'blocked', reason: 'wrong-token' });
    const { next, proof } = finalization();
    expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: { ...next, writeToken: 'attempt-B' } }, written))
      .toEqual({ kind: 'blocked', reason: 'wrong-token' });
  });

  it('detects an old tab changing raw data without updating the receipt', () => {
    const foreign = observe('legacy-actor-replaced-primary');
    const pending = reservation();
    expect(reserveStudyWrite(initial, { ...request, observation: foreign }))
      .toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    expect(finalizeStudyWrite(pending, 'attempt-A', foreign)).toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    const { next, proof } = finalization();
    expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: next }, foreign))
      .toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
  });

  it('never acknowledges a successful primary write when final receipt completion is uncertain', () => {
    const { next, proof } = finalization();
    expect(acknowledgeStudyWrite(proof, { kind: 'uncertain' }, written))
      .toEqual({ kind: 'blocked', reason: 'not-committed' });
    expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: reservation() }, written))
      .toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: next }, unavailable))
      .toEqual({ kind: 'blocked', reason: 'storage-unavailable' });
  });

  it('requires the same generation and revision, even when old and new raw state look identical', () => {
    expect(reserveStudyWrite(initial, { ...request, expected: { ...initial, generation: 'replacement' } }))
      .toEqual({ kind: 'blocked', reason: 'stale-draft' });
    const { next, proof } = finalization();
    for (const changed of [{ ...next, generation: 'replacement' }, { ...next, revision: 2 }]) {
      expect(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: changed }, written))
        .toEqual({ kind: 'blocked', reason: 'stale-draft' });
    }
  });

  it('does not bootstrap automatically from an absent, unreadable, or unknown receipt', () => {
    for (const unseen of [undefined, null]) {
      expect(reserveStudyWrite(unseen, request)).toEqual({ kind: 'blocked', reason: 'receipt-unavailable' });
    }
    for (const invalid of [
      [], {}, 'ready', { ...initial, kind: 'v-next' }, { ...initial, version: 2 },
      { ...initial, newGuard: 'unsupported' }, { ...initial, revision: -1 },
      { ...initial, revision: '0' }, { ...initial, writeToken: 'unexpected' },
      { ...initial, fingerprint: '' }, { ...initial, generation: null },
      { ...initial, kind: 'pending', nextFingerprint: initial.fingerprint },
    ]) {
      expect(reserveStudyWrite(invalid, request)).toEqual({ kind: 'blocked', reason: 'unreadable-receipt' });
    }
    expect(reserveStudyWrite(initial, { ...request, observation: unavailable }))
      .toEqual({ kind: 'blocked', reason: 'storage-unavailable' });
  });

  it('requires exactly the known own fields rather than accepting inherited receipt data', () => {
    const { fingerprint, ...rest } = initial;
    const inherited = Object.assign(Object.create({ fingerprint }), rest, { unrelated: true });
    expect(reserveStudyWrite(inherited, request)).toEqual({ kind: 'blocked', reason: 'unreadable-receipt' });
    const withSymbol = { ...initial, [Symbol('unknown extension')]: true };
    expect(reserveStudyWrite(withSymbol, request)).toEqual({ kind: 'blocked', reason: 'unreadable-receipt' });
    expect(reserveStudyWrite(Object.assign(Object.create(null), initial), request)).toMatchObject({ kind: 'reserve' });
  });

  it('rejects no-op, reused current token, and revision overflow without writing anything', () => {
    expect(reserveStudyWrite(initial, { ...request, nextFingerprint: initial.fingerprint }))
      .toEqual({ kind: 'blocked', reason: 'invalid-proposal' });
    const ready = finalization().next;
    const duplicate = { ...request, expected: ready, observation: written, nextFingerprint: 'next' };
    expect(reserveStudyWrite(ready, duplicate)).toEqual({ kind: 'blocked', reason: 'invalid-proposal' });
    const exhausted = { ...ready, revision: Number.MAX_SAFE_INTEGER };
    expect(reserveStudyWrite(exhausted, { ...duplicate, expected: exhausted, writeToken: 'later' }))
      .toEqual({ kind: 'blocked', reason: 'revision-exhausted' });
    expect(finalizeStudyWrite(ready, 'attempt-A', written)).toEqual({ kind: 'blocked', reason: 'not-pending' });
  });
});
