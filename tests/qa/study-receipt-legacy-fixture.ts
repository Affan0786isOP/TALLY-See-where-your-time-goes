// Test entry only. Uses real localStorage and an isolated IndexedDB receipt,
// but it is not a candidate app, migration, or production writer adapter.
import type { StudyObservation, StudyWriteReceipt } from '../../src/storage/studyWriteReceipt';

const protocolUrl = '/qa-candidate/protocol.js';
const { reserveStudyWrite } = await import(protocolUrl) as typeof import('../../src/storage/studyWriteReceipt');
const primary = 'tally.data';
const generation = 'qa-mixed-version';

async function fingerprint(raw: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function receiptStore(mode: IDBTransactionMode, decide: (store: IDBObjectStore) => IDBRequest) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('qa-mixed-version-receipt', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('receipt'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Could not open isolated receipt store.'));
  });
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction('receipt', mode);
      const request = decide(tx.objectStore('receipt'));
      tx.oncomplete = () => resolve(request.result as unknown);
      tx.onabort = () => reject(tx.error ?? new Error('Isolated receipt transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function seed(raw: string) {
  const current = {
    version: 1, kind: 'ready', generation, revision: 0,
    fingerprint: await fingerprint(raw), writeToken: null,
  } as const satisfies StudyWriteReceipt;
  localStorage.setItem(primary, raw);
  await receiptStore('readwrite', (store) => store.put(current, 'current'));
  return current;
}

type Initial = Awaited<ReturnType<typeof seed>>;

export async function inspect(expected: Initial) {
  const raw = localStorage.getItem(primary);
  const observation: StudyObservation = raw === null
    ? { kind: 'unavailable' }
    : { kind: 'read', fingerprint: await fingerprint(raw) };
  const receipt = await receiptStore('readonly', (store) => store.get('current'));
  const proposal = reserveStudyWrite(receipt, {
    expected, observation, nextFingerprint: 'qa-counterfactual-postimage', writeToken: 'qa-probe-only',
  });
  // No write, even if the pure protocol proposes a reservation.
  return { raw, receipt, proposal, backup: localStorage.getItem('tally.recovery') };
}
