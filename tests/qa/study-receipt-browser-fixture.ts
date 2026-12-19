// Browser QA fixture. This module is transpiled only by the standalone spec.
import type { PendingWriteProof, StudyObservation, StudyWriteReceipt } from '../../src/storage/studyWriteReceipt';

const protocolUrl = '/synthetic-study-receipt-protocol.js';
const { acknowledgeStudyWrite, finalizeStudyWrite, reserveStudyWrite } =
  await import(protocolUrl) as typeof import('../../src/storage/studyWriteReceipt');

const DB = 'qa:synthetic-receipt-proof';
const RAW = 'qa:synthetic-primary-bytes';
const STORE = 'fictional-receipts';
const SLOT = 'current';
const INITIAL = {
  version: 1, kind: 'ready', generation: 'qa-generation', revision: 0,
  fingerprint: 'fictional:original', writeToken: null,
} as const satisfies StudyWriteReceipt;

async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('QA database open was blocked.'));
  });
}

async function transaction<T>(
  mode: 'readonly' | 'readwrite',
  decide: (current: unknown) => { value: T; next?: StudyWriteReceipt; abort?: boolean },
): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const read = store.get(SLOT);
      let response: { value: T } | undefined;
      tx.oncomplete = () => response ? resolve(response.value) : reject(new Error('No transaction response.'));
      tx.onabort = () => reject(tx.error ?? new Error('QA transaction aborted.'));
      read.onsuccess = () => {
        const outcome = decide(read.result as unknown);
        response = { value: outcome.value };
        if (outcome.next) store.put(outcome.next, SLOT);
        if (outcome.abort) tx.abort();
      };
    });
  } finally {
    db.close();
  }
}

function observe(cached?: string): StudyObservation {
  const fingerprint = cached ?? localStorage.getItem(RAW);
  return fingerprint == null ? { kind: 'unavailable' } : { kind: 'read', fingerprint };
}

export async function seed() {
  localStorage.setItem(RAW, INITIAL.fingerprint);
  await transaction('readwrite', () => ({ value: null, next: INITIAL }));
}

// Artificial legacy actor: changes only the isolated raw key, never the receipt.
export function replaceRaw(value: string) {
  localStorage.setItem(RAW, value);
}

export function reserve(
  token: string,
  nextFingerprint: string,
  options: { cachedPreimage?: string; expectedRevision?: number; expectedFingerprint?: string } = {},
) {
  return transaction('readwrite', (current) => {
    const result = reserveStudyWrite(current, {
      expected: {
        generation: INITIAL.generation, revision: options.expectedRevision ?? INITIAL.revision,
        fingerprint: options.expectedFingerprint ?? INITIAL.fingerprint,
      },
      observation: observe(options.cachedPreimage), nextFingerprint, writeToken: token,
    });
    return { value: result, ...(result.kind === 'reserve' ? { next: result.next } : {}) };
  });
}

export async function writePrimary(token: string, next: string) {
  const observed = await state();
  const pending = observed.receipt as StudyWriteReceipt | undefined;
  if (pending?.kind !== 'pending' || pending.writeToken !== token || pending.nextFingerprint !== next) {
    throw new Error('QA actor cannot write without matching pending receipt.');
  }
  localStorage.setItem(RAW, next);
}

export async function complete(token: string, intentionallyAbort = false) {
  return transaction('readwrite', (current) => {
    const result = finalizeStudyWrite(current, token, observe());
    return {
      value: result,
      ...(result.kind === 'finalize' ? { next: result.next, abort: intentionallyAbort } : {}),
    };
  });
}

export async function ack(proof: PendingWriteProof) {
  const receipt = await transaction('readonly', (current) => ({ value: current }));
  return acknowledgeStudyWrite(proof, { kind: 'committed', receipt }, observe());
}

export async function state() {
  return {
    receipt: await transaction('readonly', (current) => ({ value: current })),
    raw: localStorage.getItem(RAW),
  };
}
