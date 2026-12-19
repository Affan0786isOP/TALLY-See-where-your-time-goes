import {
  confirmsAuthorityMutation, createAuthorityState, findAuthorityReceipt, isAuthorityState, planAuthorityMutation,
  type AuthorityData, type AuthorityProof, type AuthorityReceipt, type AuthorityRequest, type AuthorityState,
} from './studyAuthorityModel';

const storeName = 'candidate';
const stateKey = 'current';
export type AuthorityResult<T> =
  | { status: 'committed'; value: T }
  | { status: 'storage-unavailable' | 'invalid-state' | 'transaction-failed' | 'uncertain' | 'uninitialized' }
  | { status: 'blocked'; reason: 'already-initialized' | 'stale' | 'duplicate-token' | 'invalid-command' | 'stamp-exhausted' };

type Decision<T> = { result: AuthorityResult<T>; next?: AuthorityState };

/** Synthetic QA only. No production callers, legacy keys, migration, or
 * cross-product reset. Browser-local candidates use a separate DB namespace. */
export function createStudyAuthorityDatabase(factory: IDBFactory | undefined, namespace: string, deadlineMs = 4000) {
  if (!/^[a-z0-9-]{1,40}$/.test(namespace)) throw new TypeError('Invalid QA namespace.');
  const name = `tally.qa.study-authority.${namespace}`;

  function transact<T>(mode: 'readonly' | 'readwrite' | 'initialize', decide: (current: AuthorityState | null) => Decision<T>): Promise<AuthorityResult<T>> {
    if (!factory) return Promise.resolve({ status: 'storage-unavailable' });
    return new Promise(resolve => {
      let finished = false;
      let db: IDBDatabase | undefined;
      let tx: IDBTransaction | undefined;
      let decided: AuthorityResult<T> = { status: 'transaction-failed' };
      const finish = (result: AuthorityResult<T>) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        db?.close();
        resolve(result);
      };
      const abort = () => { try { tx?.abort(); } catch { /* Cannot infer commit from abort failure. */ } };
      const timer = setTimeout(() => {
        if (tx && mode !== 'readonly') {
          finish({ status: 'uncertain' });
          abort();
        } else {
          finish({ status: 'storage-unavailable' });
        }
      }, deadlineMs);

      try {
        const request = factory.open(name, 1);
        let absent = false;
        request.onupgradeneeded = () => {
          // An open against a missing database starts a creation transaction.
          // Abort even after the caller's deadline. Only explicit adoption may create it.
          if (finished || mode !== 'initialize') {
            absent = true;
            request.transaction?.abort();
            return;
          }
          try { request.result.createObjectStore(storeName); }
          catch { request.transaction?.abort(); }
        };
        request.onerror = () => finish({ status: absent ? 'uninitialized' : 'storage-unavailable' });
        request.onblocked = () => finish({ status: 'storage-unavailable' });
        request.onsuccess = () => {
          db = request.result;
          if (finished) { db.close(); return; }
          db.onversionchange = () => db?.close();
          if (db.objectStoreNames.length !== 1 || !db.objectStoreNames.contains(storeName)) {
            finish({ status: 'invalid-state' });
            return;
          }
          try {
            tx = db.transaction(storeName, mode === 'readonly' ? 'readonly' : 'readwrite');
            tx.oncomplete = () => finish(decided);
            tx.onabort = () => finish(decided.status === 'invalid-state' ? decided : { status: 'transaction-failed' });
            const store = tx.objectStore(storeName);
            if (store.keyPath !== null || store.autoIncrement || store.indexNames.length !== 0) {
              decided = { status: 'invalid-state' };
              abort();
              return;
            }
            const count = store.count();
            const read = store.get(stateKey);
            read.onsuccess = () => {
              if (finished) return;
              try {
                const current: unknown = read.result;
                // A foreign key or an explicit undefined value is not an empty target.
                if (count.result !== (current === undefined ? 0 : 1)
                  || (current !== undefined && !isAuthorityState(current))) {
                  decided = { status: 'invalid-state' };
                  abort();
                  return;
                }
                const decision = decide(current === undefined ? null : current as AuthorityState);
                if (decision.next) {
                  if (mode === 'readonly' || !isAuthorityState(decision.next)) {
                    decided = { status: 'invalid-state' };
                    abort();
                    return;
                  }
                  // The snapshot and its new receipt are one structured clone and
                  // one transaction. A put event alone does not acknowledge it.
                  store.put(decision.next, stateKey);
                }
                decided = decision.result;
              } catch { abort(); }
            };
          } catch {
            abort();
            if (!tx) finish({ status: 'transaction-failed' });
          }
        };
      } catch { finish({ status: 'storage-unavailable' }); }
    });
  }

  function initialize(profile: string, initial?: AuthorityData): Promise<AuthorityResult<AuthorityState>> {
    let next: AuthorityState | null;
    try { next = createAuthorityState(profile, initial === undefined ? undefined : structuredClone(initial)); }
    catch { next = null; }
    if (!next) return Promise.resolve({ status: 'invalid-state' });
    const verified = next;
    return transact('initialize', current => current
      ? { result: { status: 'blocked', reason: 'already-initialized' } }
      : { next: verified, result: { status: 'committed', value: verified } });
  }

  function mutate(proposal: AuthorityRequest): Promise<AuthorityResult<AuthorityReceipt>> {
    let fixed: AuthorityRequest;
    try { fixed = structuredClone(proposal); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityReceipt>('readwrite', current => {
      if (!current) return { result: { status: 'uninitialized' } };
      const decision = planAuthorityMutation(current, fixed);
      if (decision.kind === 'blocked') return { result: { status: 'blocked', reason: decision.reason } };
      return { next: decision.next, result: { status: 'committed', value: decision.receipt } };
    });
  }

  function readReceipt(proof: AuthorityProof): Promise<AuthorityResult<AuthorityReceipt | null>> {
    let fixed: AuthorityProof;
    try { fixed = structuredClone(proof); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityReceipt | null>('readonly', current => ({
      result: current ? { status: 'committed', value: findAuthorityReceipt(current, fixed) } : { status: 'uninitialized' },
    }));
  }

  function verifyMutation(before: AuthorityState, proposal: AuthorityRequest): Promise<AuthorityResult<AuthorityState>> {
    let fixed: { before: AuthorityState; proposal: AuthorityRequest };
    try { fixed = structuredClone({ before, proposal }); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityState>('readonly', current => ({
      result: current && confirmsAuthorityMutation(fixed.before, fixed.proposal, current)
        ? { status: 'committed', value: current } : { status: 'uncertain' },
    }));
  }

  return {
    read: () => transact<AuthorityState>('readonly', current => ({
      result: current ? { status: 'committed', value: current } : { status: 'uninitialized' },
    })),
    initialize, mutate, readReceipt, verifyMutation,
  };
}
