// Keep the wire names/version aligned with focusDatabase.ts. Unlike its normal
// storage API, this inspection must not open a missing database or run a migration.
const FOCUS_DATABASE = 'tally.focus';
const FOCUS_STORE = 'focus';
const FOCUS_VERSION = 1;
const MAX_WAIT_MS = 1000;

export type FocusPeek =
  | { status: 'absent' | 'empty' | 'occupied' }
  | { status: 'unavailable'; reason: 'inventory-unavailable' | 'read-failed' }
  | { status: 'incompatible'; reason: 'database-version' | 'database-layout' }
  | { status: 'pending'; reason: 'database-changed' | 'blocked' | 'timeout' };

/**
 * Read-only, bounded observation; even a successful empty result is not a
 * reservation. Callers must independently establish write availability and
 * recheck their full AF-07 guard before offering temporary focus. Any record
 * is occupied until the app has a versioned run/settings/reset discriminator.
 */
export function peekFocusDatabase(factory: Pick<IDBFactory, 'databases' | 'open'> | undefined): Promise<FocusPeek> {
  return new Promise(resolve => {
    let completed = false;
    let connection: IDBDatabase | undefined;
    let readOnly: IDBTransaction | undefined;
    const finish = (result: FocusPeek) => {
      if (completed) return;
      completed = true;
      clearTimeout(timeout);
      connection?.close();
      resolve(result);
    };
    const failure = () => finish({ status: 'unavailable', reason: 'read-failed' });
    const timeout = setTimeout(() => {
      try { readOnly?.abort(); } catch { /* It may already be inactive. */ }
      finish({ status: 'pending', reason: 'timeout' });
    }, MAX_WAIT_MS);

    try {
      if (typeof factory?.databases !== 'function') {
        finish({ status: 'unavailable', reason: 'inventory-unavailable' });
        return;
      }
      void factory.databases().then(items => {
        if (completed) return;
        const item = items.find(database => database.name === FOCUS_DATABASE);
        if (!item) {
          finish({ status: 'absent' });
          return;
        }
        if (item.version !== FOCUS_VERSION) {
          finish({ status: 'incompatible', reason: 'database-version' });
          return;
        }

        // No version argument: a listed DB that disappeared may provoke the
        // create/upgrade event. Always abort it, even if the UI already timed out.
        let request: IDBOpenDBRequest;
        try { request = factory.open(FOCUS_DATABASE); } catch { failure(); return; }
        request.onupgradeneeded = () => {
          try { request.transaction?.abort(); } finally {
            finish({ status: 'pending', reason: 'database-changed' });
          }
        };
        request.onblocked = () => finish({ status: 'pending', reason: 'blocked' });
        request.onerror = failure;
        request.onsuccess = () => {
          const db = request.result;
          if (completed) {
            db.close();
            return;
          }
          connection = db;
          db.onversionchange = () => finish({ status: 'pending', reason: 'database-changed' });
          try {
            if (db.version !== item.version) {
              finish({ status: 'pending', reason: 'database-changed' });
              return;
            }
            if (db.objectStoreNames.length !== 1 || !db.objectStoreNames.contains(FOCUS_STORE)) {
              finish({ status: 'incompatible', reason: 'database-layout' });
              return;
            }
            const tx = db.transaction(FOCUS_STORE, 'readonly');
            readOnly = tx;
            const count = tx.objectStore(FOCUS_STORE).count();
            let observed: number | undefined;
            count.onsuccess = () => { observed = count.result; };
            count.onerror = failure;
            tx.onabort = failure;
            tx.oncomplete = () => {
              if (observed === undefined) failure();
              else finish({ status: observed === 0 ? 'empty' : 'occupied' });
            };
          } catch {
            failure();
          }
        };
      }).catch(() => finish({ status: 'unavailable', reason: 'inventory-unavailable' }));
    } catch {
      finish({ status: 'unavailable', reason: 'inventory-unavailable' });
    }
  });
}
