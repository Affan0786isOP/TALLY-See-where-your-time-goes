import { hasConflict, isSession, type Session } from '../../src/domain/session';
import { sameAuthorityStamp, type AuthorityStamp } from '../../src/storage/studyAuthorityModel';

export const databaseName = 'tally.qa.unified-profile.v1';
const store = 'authority';
const key = 'current';
const profile = 'fictional-profile';
const expireMs = 4000;

type Draft = { id: string; activeMs: number };
type Command = { kind: 'add'; session: Session } | { kind: 'queue-review'; draft: Draft } | { kind: 'reset'; confirm: true };
type Request = { expected: AuthorityStamp; token: string; command: Command };
type Receipt = { token: string; kind: Command['kind']; before: AuthorityStamp; after: AuthorityStamp };
type State = { schemaVersion: 1; stamp: AuthorityStamp; sessions: readonly Session[]; pending: readonly Draft[]; receipts: readonly Receipt[] };
type Result<T> = { kind: 'committed'; value: T }
  | { kind: 'uninitialized' | 'unknown-state' | 'unavailable' | 'failed' | 'uncertain' }
  | { kind: 'blocked'; reason: 'already-initialized' | 'stale' | 'repeated-token' | 'invalid-command' };
type Decision<T> = { outcome: Result<T>; next?: State };

const own = (value: object, field: PropertyKey) => Object.hasOwn(value, field);
const exact = (value: unknown, fields: readonly string[]): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
  && Reflect.ownKeys(value).length === fields.length && fields.every(field => own(value, field));
const smallId = (value: unknown): value is string => typeof value === 'string' && /^[a-z\d-]{1,80}$/.test(value);
const index = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function session(value: unknown): value is Session {
  if (!isSession(value) || value.id !== value.id.toLowerCase()) return false;
  const keys = ['id', 'studyDate', 'createdAt', 'subject', 'minutes', 'confidence'];
  if (value.topic !== undefined) keys.push('topic');
  return exact(value, keys);
}
function draft(value: unknown): value is Draft {
  return exact(value, ['id', 'activeMs']) && smallId(value.id)
    && index(value.activeMs) && value.activeMs > 0 && value.activeMs <= 24 * 60 * 60_000;
}
function stamp(value: unknown): value is AuthorityStamp {
  return exact(value, ['profile', 'epoch', 'revision']) && value.profile === profile && index(value.epoch) && index(value.revision);
}
function nextStamp(before: AuthorityStamp, kind: Command['kind']): AuthorityStamp | null {
  if (kind === 'reset') return before.epoch === Number.MAX_SAFE_INTEGER ? null : { ...before, epoch: before.epoch + 1, revision: 0 };
  return before.revision === Number.MAX_SAFE_INTEGER ? null : { ...before, revision: before.revision + 1 };
}
function receipt(value: unknown): value is Receipt {
  if (!exact(value, ['token', 'kind', 'before', 'after']) || !smallId(value.token)
    || (value.kind !== 'add' && value.kind !== 'queue-review' && value.kind !== 'reset')
    || !stamp(value.before) || !stamp(value.after)) return false;
  const next = nextStamp(value.before, value.kind);
  return next !== null && sameAuthorityStamp(value.after, next);
}
function list(value: unknown): value is unknown[] {
  return Array.isArray(value) && Reflect.ownKeys(value).length === value.length + 1;
}
function state(value: unknown): value is State {
  if (!exact(value, ['schemaVersion', 'stamp', 'sessions', 'pending', 'receipts']) || value.schemaVersion !== 1 || !stamp(value.stamp)
    || !list(value.sessions) || !Array.from(value.sessions).every(session) || !list(value.pending)
    || !Array.from(value.pending).every(draft) || !list(value.receipts) || !Array.from(value.receipts).every(receipt)) return false;
  const rows = value.sessions as Session[];
  const reviews = value.pending as Draft[];
  const receipts = value.receipts as Receipt[];
  if (hasConflict(rows) || new Set(reviews.map(review => review.id)).size !== reviews.length
    || new Set(receipts.map(operation => operation.token)).size !== receipts.length) return false;
  const latest = receipts.at(-1);
  if (!latest) return value.stamp.epoch === 0 && value.stamp.revision === 0 && rows.length === 0 && reviews.length === 0;
  return sameAuthorityStamp(latest.after, value.stamp)
    && receipts.every((operation, i) => i === 0 || (operation.kind !== 'reset'
      && sameAuthorityStamp(receipts[i - 1]!.after, operation.before)));
}

const blocked = <T>(reason: Extract<Result<T>, { kind: 'blocked' }>['reason']): Decision<T> => ({
  outcome: { kind: 'blocked', reason },
});
function plan(current: State | null, proposal: Request): Decision<Receipt> {
  if (!current) return { outcome: { kind: 'uninitialized' } };
  if (!stamp(proposal.expected) || !smallId(proposal.token) || !proposal.command) return blocked('invalid-command');
  if (!sameAuthorityStamp(proposal.expected, current.stamp)) return blocked('stale');
  if (current.receipts.some(value => value.token === proposal.token)) return blocked('repeated-token');
  const command = proposal.command;
  const next = nextStamp(current.stamp, command.kind);
  if (!next) return blocked('invalid-command');
  const evidence: Receipt = { token: proposal.token, kind: command.kind, before: current.stamp, after: next };
  let updated: State = { ...current, stamp: next, receipts: [...current.receipts, evidence] };

  switch (command.kind) {
    case 'add':
      if (!exact(command, ['kind', 'session']) || !session(command.session)) return blocked('invalid-command');
      updated = { ...updated, sessions: [...current.sessions, command.session] };
      break;
    case 'queue-review':
      if (!exact(command, ['kind', 'draft']) || !draft(command.draft)) return blocked('invalid-command');
      updated = { ...updated, pending: [...current.pending, command.draft] };
      break;
    case 'reset':
      if (!exact(command, ['kind', 'confirm']) || command.confirm !== true) return blocked('invalid-command');
      // The retained reset receipt has no subjects, topics, or draft contents.
      updated = { ...updated, sessions: [], pending: [], receipts: [evidence] };
      break;
    default: return blocked('invalid-command');
  }
  return state(updated) ? { next: updated, outcome: { kind: 'committed', value: evidence } } : blocked('invalid-command');
}

/** Disposable test authority only. No legacy keys, production registration, or import. */
export function useFictionalAuthority(factory: IDBFactory) {
  function call<T>(mode: IDBTransactionMode, initialize: boolean, choose: (current: State | null) => Decision<T>): Promise<Result<T>> {
    return new Promise(resolve => {
      let settled = false;
      let absent = false;
      let db: IDBDatabase | undefined;
      let tx: IDBTransaction | undefined;
      let decision: Result<T> = { kind: 'failed' };
      const finish = (result: Result<T>) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        db?.close();
        resolve(result);
      };
      const abort = () => { try { tx?.abort(); } catch { /* May already have committed. */ } };
      const timer = setTimeout(() => {
        finish({ kind: tx && mode === 'readwrite' ? 'uncertain' : 'unavailable' });
        abort();
      }, expireMs);

      try {
        const opening = factory.open(databaseName, 1);
        opening.onupgradeneeded = () => {
          if (!initialize || settled) {
            absent = true;
            opening.transaction?.abort();
          } else {
            opening.result.createObjectStore(store);
          }
        };
        opening.onerror = () => finish({ kind: absent ? 'uninitialized' : 'unavailable' });
        opening.onblocked = () => finish({ kind: 'unavailable' });
        opening.onsuccess = () => {
          db = opening.result;
          if (settled) { db.close(); return; }
          db.onversionchange = () => db?.close();
          if (db.objectStoreNames.length !== 1 || !db.objectStoreNames.contains(store)) {
            finish({ kind: 'unknown-state' }); return;
          }
          try {
            tx = db.transaction(store, mode);
            tx.oncomplete = () => finish(decision);
            tx.onabort = () => finish(decision.kind === 'unknown-state' ? decision : { kind: 'failed' });
            const objectStore = tx.objectStore(store);
            if (objectStore.keyPath !== null || objectStore.autoIncrement || objectStore.indexNames.length) {
              decision = { kind: 'unknown-state' };
              abort();
              return;
            }
            const reading = objectStore.get(key);
            reading.onsuccess = () => {
              if (settled) return;
              try {
                const current: unknown = reading.result;
                if (current !== undefined && !state(current)) {
                  decision = { kind: 'unknown-state' };
                  abort();
                  return;
                }
                const { outcome, next } = choose(current === undefined ? null : current as State);
                if (next) objectStore.put(next, key);
                decision = outcome;
              } catch { abort(); }
            };
          } catch {
            if (tx) abort(); else finish({ kind: 'failed' });
          }
        };
      } catch { finish({ kind: 'unavailable' }); }
    });
  }
  return {
    initialize: () => call<State>('readwrite', true, current => {
      if (current) return blocked('already-initialized');
      const next: State = { schemaVersion: 1, stamp: { profile, epoch: 0, revision: 0 }, sessions: [], pending: [], receipts: [] };
      return { next, outcome: { kind: 'committed', value: next } };
    }),
    inspect: () => call<State>('readonly', false, current => ({
      outcome: current ? { kind: 'committed', value: current } : { kind: 'uninitialized' },
    })),
    mutate: (proposal: Request) => {
      let fixed: Request;
      try { fixed = structuredClone(proposal); } catch { return Promise.resolve({ kind: 'blocked', reason: 'invalid-command' } as const); }
      return call<Receipt>('readwrite', false, current => plan(current, fixed));
    },
  };
}
