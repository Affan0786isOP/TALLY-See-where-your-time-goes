const DB = 'tally.focus';
const STORE = 'focus';
const STATE = 'current';

type Decision<State, Result> =
  | { kind: 'unchanged'; result: Result }
  | { kind: 'put'; next: State; result: Result };
export type FocusTransactionResult<Value> =
  | { status: 'committed'; value: Value }
  | { status: 'storage-unavailable' | 'invalid-state' | 'transaction-failed' };

/**
 * Focus-only persistence primitive for the S0 fallback. It does not commit a
 * study entry, alter localStorage, implement restore/reset, or migrate any data.
 * A session batch needs a separate checked commit protocol.
 */
export function createFocusDatabase<State>(
  factory: IDBFactory | undefined,
  isState: (value: unknown) => value is State,
) {
  function open(): Promise<IDBDatabase | null> {
    if (!factory) return Promise.resolve(null);
    return new Promise(resolve => {
      let blocked = false;
      try {
        const request = factory.open(DB, 1);
        request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
        request.onblocked = () => { blocked = true; resolve(null); };
        request.onerror = () => { resolve(null); };
        request.onsuccess = () => {
          if (blocked) {
            request.result.close();
            return;
          }
          request.result.onversionchange = () => { request.result.close(); };
          resolve(request.result);
        };
      } catch {
        resolve(null);
      }
    });
  }

  async function transact<Result>(
    decide: (current: State | null) => Decision<State, Result>,
    mode: IDBTransactionMode = 'readwrite',
  ): Promise<FocusTransactionResult<Result>> {
    const db = await open();
    if (!db) return { status: 'storage-unavailable' };
    return new Promise(resolve => {
      let result: FocusTransactionResult<Result> = { status: 'transaction-failed' };
      let tx: IDBTransaction;
      try {
        tx = db.transaction(STORE, mode);
      } catch {
        db.close();
        resolve(result);
        return;
      }
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onabort = () => {
        db.close();
        resolve(result.status === 'invalid-state' ? result : { status: 'transaction-failed' });
      };
      const store = tx.objectStore(STORE);
      const read = store.get(STATE);
      read.onsuccess = () => {
        try {
          const current: unknown = read.result;
          if (current !== undefined && !isState(current)) {
            result = { status: 'invalid-state' };
            tx.abort();
            return;
          }
          // Keep read, decision and mutation in the active transaction. A promise
          // or callback that yields to the event loop cannot extend this scope.
          const decision = decide(current === undefined ? null : current as State);
          if (decision.kind === 'put') {
            if (mode !== 'readwrite' || !isState(decision.next)) {
              result = { status: 'invalid-state' };
              tx.abort();
              return;
            }
            store.put(decision.next, STATE);
          } else if (decision.kind !== 'unchanged') {
            tx.abort();
            return;
          }
          result = { status: 'committed', value: decision.result };
        } catch {
          tx.abort();
        }
      };
    });
  }

  return {
    read: () => transact(current => ({ kind: 'unchanged', result: current }), 'readonly'),
    transact: <Result>(decide: (current: State | null) => Decision<State, Result>) => transact(decide),
  };
}
