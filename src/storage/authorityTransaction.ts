const storeName = 'candidate';
const stateKey = 'current';
export type AuthorityResult<T> =
  | { status: 'committed'; value: T }
  | { status: 'storage-unavailable' | 'invalid-state' | 'transaction-failed' | 'uncertain' | 'uninitialized' }
  | { status: 'blocked'; reason: 'already-initialized' | 'stale' | 'duplicate-token' | 'invalid-command' | 'stamp-exhausted' };

type Decision<T, State> = { result: AuthorityResult<T>; next?: State };

export function createAuthorityTransaction<State>(factory: IDBFactory | undefined, name: string,
  validate: (value: unknown) => value is State, deadlineMs = 4000) {
  return function transact<T>(mode: 'readonly' | 'readwrite' | 'initialize', decide: (current: State | null) => Decision<T, State>): Promise<AuthorityResult<T>> {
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
            // Request a durable flush before acknowledging an edit. The
            // receipt and its postcondition still require a fresh readback.
            tx = mode === 'readonly' ? db.transaction(storeName, 'readonly')
              : db.transaction(storeName, 'readwrite', { durability: 'strict' });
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
                  || (current !== undefined && !validate(current))) {
                  decided = { status: 'invalid-state' };
                  abort();
                  return;
                }
                const decision = decide(current === undefined ? null : current as State);
                if (decision.next) {
                  if (mode === 'readonly' || !validate(decision.next)) {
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
}
