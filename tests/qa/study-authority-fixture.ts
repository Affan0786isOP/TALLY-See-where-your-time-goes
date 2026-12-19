import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';

const fixture = 'browser-probe';
const writer = () => createStudyAuthorityDatabase(indexedDB, fixture);
const rawName = 'tally.qa.study-authority.browser-probe';

function replaceForQa(value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(rawName, 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('candidate', 'readwrite');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.objectStore('candidate').put(value, 'current');
    };
  });
}

const api = {
  ...writer(),
  replaceForQa,
  async abortAfterPut(proposal: Parameters<ReturnType<typeof writer>['mutate']>[0]) {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value: unknown, key?: IDBValidKey) {
      const request = original.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort(), { once: true });
      return request;
    };
    try { return await writer().mutate(proposal); }
    finally { IDBObjectStore.prototype.put = original; }
  },
  async delayAcknowledgement(proposal: Parameters<ReturnType<typeof writer>['mutate']>[0]) {
    const original = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function(...args: Parameters<typeof original>) {
      const tx = original.apply(this, args);
      if (tx.mode === 'readwrite') {
        Object.defineProperty(tx, 'oncomplete', {
          configurable: true,
          set: (validator: EventListener) => {
            tx.addEventListener('complete', (event) => {
              // The underlying database committed. Simulate a caller failing
              // to observe that callback before its deadline, not an OS crash.
              setTimeout(() => validator.call(tx, event), 900);
            }, { once: true });
          },
        });
      }
      return tx;
    };
    try { return await createStudyAuthorityDatabase(indexedDB, fixture, 250).mutate(proposal); }
    finally { IDBDatabase.prototype.transaction = original; }
  },
};

declare global { interface Window { tallyAuthorityQa: typeof api } }
window.tallyAuthorityQa = api;
