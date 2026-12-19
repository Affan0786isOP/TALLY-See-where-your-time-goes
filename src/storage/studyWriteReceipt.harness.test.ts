import { describe, expect, it } from 'vitest';
import {
  acknowledgeStudyWrite, finalizeStudyWrite, reserveStudyWrite,
  type StudyObservation, type StudyWriteReceipt,
} from './studyWriteReceipt';

// This is an in-memory protocol harness, not a browser, IndexedDB, or
// localStorage test. Only the observations explicitly supplied to it are known.
const initial = {
  version: 1, kind: 'ready', generation: 'profile-A', revision: 0,
  fingerprint: 'initial-raw', writeToken: null,
} as const satisfies StudyWriteReceipt;

const observe = (fingerprint: string): StudyObservation => ({ kind: 'read', fingerprint });
const proposed = 'first-post-image';
const token = 'first-token';

function fakePorts() {
  let receipt: StudyWriteReceipt = { ...initial };
  let primary = initial.fingerprint as string;
  let primaryChanges = 0;
  const acknowledgeLog: string[] = [];
  return {
    observe: () => observe(primary),
    primaryChanges: () => primaryChanges,
    readReceipt: () => receipt,
    commitReceipt: (next: StudyWriteReceipt) => { receipt = structuredClone(next); },
    replacePrimary: (next: string) => { primary = next; primaryChanges++; },
    report: (result: ReturnType<typeof acknowledgeStudyWrite>) => {
      if (result.kind === 'acknowledged') acknowledgeLog.push(result.stamp.fingerprint);
    },
    acknowledgements: () => [...acknowledgeLog],
  };
}

type FakePorts = ReturnType<typeof fakePorts>;
function firstReservation(ports: FakePorts) {
  const result = reserveStudyWrite(ports.readReceipt(), {
    expected: initial, observation: ports.observe(), nextFingerprint: proposed, writeToken: token,
  });
  if (result.kind !== 'reserve') throw new Error('Harness could not propose the expected initial reservation.');
  return result.next;
}

function secondReservation(ports: FakePorts, observation = ports.observe()) {
  return reserveStudyWrite(ports.readReceipt(), {
    expected: initial, observation, nextFingerprint: 'second-post-image', writeToken: 'second-token',
  });
}

function afterWrite(ports: FakePorts) {
  const result = finalizeStudyWrite(ports.readReceipt(), token, ports.observe());
  if (result.kind !== 'finalize') throw new Error('Harness could not propose the expected final receipt.');
  return result;
}

describe('study receipt crash protocol · fake transactional ports only', () => {
  it('permits another writer if reservation transaction never committed and primary never changed', () => {
    const ports = fakePorts();
    expect(firstReservation(ports)).toMatchObject({ kind: 'pending' });
    // Reservation proposed but simulated transaction aborts before any primary write.
    expect(ports.readReceipt()).toEqual(initial);
    expect(ports.primaryChanges()).toBe(0);
    expect(secondReservation(ports)).toMatchObject({ kind: 'reserve', next: { writeToken: 'second-token' } });
    expect(ports.acknowledgements()).toEqual([]);
  });

  it('blocks another writer after the reservation commits even if the original never wrote', () => {
    const ports = fakePorts();
    ports.commitReceipt(firstReservation(ports));
    const pending = ports.readReceipt();
    expect(secondReservation(ports)).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    expect(finalizeStudyWrite(pending, token, ports.observe()))
      .toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    expect(ports.readReceipt()).toEqual(pending);
    expect(ports.primaryChanges()).toBe(0);
    expect(ports.acknowledgements()).toEqual([]);
  });

  it('holds pending after primary write and after an aborted/uncertain final receipt transaction', () => {
    const ports = fakePorts();
    ports.commitReceipt(firstReservation(ports));
    ports.replacePrimary(proposed);
    const pending = ports.readReceipt();
    expect(secondReservation(ports)).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    const { proof, next } = afterWrite(ports);
    // Final receipt proposed; simulate a crash before durable completion.
    expect(next.kind).toBe('ready');
    ports.report(acknowledgeStudyWrite(proof, { kind: 'uncertain' }, ports.observe()));
    expect(secondReservation(ports, observe(initial.fingerprint))).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    expect(ports.readReceipt()).toEqual(pending);
    expect(ports.primaryChanges()).toBe(1);
    expect(ports.acknowledgements()).toEqual([]);
  });

  it('does not report success before UI acknowledgement even when the final receipt committed', () => {
    const ports = fakePorts();
    ports.commitReceipt(firstReservation(ports));
    ports.replacePrimary(proposed);
    const { next, proof } = afterWrite(ports);
    ports.commitReceipt(next);
    // Lost UI notification is distinct from loss of the durable write.
    expect(ports.acknowledgements()).toEqual([]);
    expect(secondReservation(ports, observe(initial.fingerprint))).toEqual({ kind: 'blocked', reason: 'stale-draft' });
    ports.report(acknowledgeStudyWrite(proof, { kind: 'committed', receipt: ports.readReceipt() }, ports.observe()));
    expect(ports.acknowledgements()).toEqual([proposed]);
  });

  it('detects an observed legacy mutation after the final receipt and withholds success', () => {
    const ports = fakePorts();
    ports.commitReceipt(firstReservation(ports));
    ports.replacePrimary(proposed);
    const { next, proof } = afterWrite(ports);
    ports.commitReceipt(next);
    ports.replacePrimary('legacy-raw-change');
    const result = acknowledgeStudyWrite(proof, { kind: 'committed', receipt: ports.readReceipt() }, ports.observe());
    expect(result).toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    ports.report(result);
    expect(ports.readReceipt()).toEqual(next);
    expect(ports.observe()).toEqual(observe('legacy-raw-change'));
    expect(ports.acknowledgements()).toEqual([]);
  });

  it('never releases a pending reservation after a rollback-looking raw observation', () => {
    const ports = fakePorts();
    ports.commitReceipt(firstReservation(ports));
    ports.replacePrimary(proposed);
    const pending = ports.readReceipt();
    // Both a stale renderer and an external writer restoring the pre-image can
    // return this same observation. Neither proves the primary write never ran.
    const cachedPreImage = observe(initial.fingerprint);
    expect(secondReservation(ports, cachedPreImage)).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    ports.replacePrimary(initial.fingerprint);
    expect(finalizeStudyWrite(pending, token, ports.observe()))
      .toEqual({ kind: 'blocked', reason: 'fingerprint-mismatch' });
    expect(secondReservation(ports)).toEqual({ kind: 'blocked', reason: 'receipt-pending' });
    expect(ports.readReceipt()).toEqual(pending);
    expect(ports.acknowledgements()).toEqual([]);
  });
});
