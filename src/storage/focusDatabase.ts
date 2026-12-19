const DB = 'tally.focus';
const STORE = 'focus';
const STATE = 'current';

type Decision<State, Result> =
  | { kind: 'unchanged'; result: Result }
  | { kind: 'put'; next: State; result: Result };
export type FocusTransactionResult<Value> =
  | { status: 'committed'; value: Value }
  | { status: 'storage-unavailable' | 'invalid-state' | 'transaction-failed' | 'read-timeout' | 'write-unconfirmed' };
type FocusDeadlines = { openMs: number; transactionMs: number };

/**
 * Focus-only persistence primitive for the S0 fallback. It does not commit a
 * study entry, alter localStorage, implement restore/reset, or migrate any data.
 * A session batch needs a separate checked commit protocol.
 */
export function createFocusDatabase<State>(
  factory: IDBFactory | undefined,
  isState: (value: unknown) => value is State,
  deadlines?: FocusDeadlines,
) {
  function open(): Promise<IDBDatabase | null> {
    if (!factory) return Promise.resolve(null);
    return new Promise(resolve => {
      let settled = false;
      let upgrade: IDBTransaction | null = null;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const finish = (db: IDBDatabase | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (!db && upgrade) {
          try { upgrade.abort(); } catch { /* Upgrade may have already committed. */ }
        }
        resolve(db);
      };
      if (deadlines) timeout = setTimeout(() => finish(null), deadlines.openMs);
      try {
        const request = factory.open(DB, 1);
        request.onupgradeneeded = () => {
          upgrade = request.transaction;
          // There is no open-request cancellation API. A request that receives
          // a delayed upgrade event must not create its object store.
          if (settled) {
            try { upgrade?.abort(); } catch { /* Already inactive. */ }
            return;
          }
          try { request.result.createObjectStore(STORE); } catch { finish(null); }
        };
        request.onblocked = () => finish(null);
        request.onerror = () => finish(null);
        request.onsuccess = () => {
          const db = request.result;
          if (settled) {
            db.close();
            return;
          }
          db.onversionchange = () => db.close();
          finish(db);
        };
      } catch {
        finish(null);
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
      let settled = false;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const finish = (outcome: FocusTransactionResult<Result>, tryAbort = false) => {
        if (settled) return;
        settled = true; // No late read, abort or completion can change the returned decision.
        clearTimeout(timeout);
        if (tryAbort) {
          try { tx.abort(); } catch { /* A write may have already committed. Re-read, do not replay. */ }
        }
        db.close();
        resolve(outcome);
      };
      try {
        tx = db.transaction(STORE, mode);
      } catch {
        finish(result);
        return;
      }
      if (deadlines) timeout = setTimeout(() => finish({
        status: mode === 'readonly' ? 'read-timeout' : 'write-unconfirmed',
      }, true), deadlines.transactionMs);
      tx.oncomplete = () => finish(result);
      tx.onabort = () => finish(result.status === 'invalid-state' ? result : { status: 'transaction-failed' });
      try {
        const store = tx.objectStore(STORE);
        const read = store.get(STATE);
        read.onsuccess = () => {
          if (settled) return;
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
            finish({ status: 'transaction-failed' }, true);
          }
        };
      } catch {
        finish({ status: 'transaction-failed' }, true);
      }
    });
  }

  return {
    read: () => transact(current => ({ kind: 'unchanged', result: current }), 'readonly'),
    transact: <Result>(decide: (current: State | null) => Decision<State, Result>) => transact(decide),
  };
}
