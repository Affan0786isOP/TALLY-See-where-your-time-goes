import { isFocusRun } from '../../src/domain/focusRunValidation';
import { startFocusTimer, transitionFocusTimer, type FocusReview, type FocusRun } from '../../src/domain/focusTimer';

type State = { version: 1; active: FocusRun; pending: null }
  | { version: 1; active: null; pending: FocusReview };

function hasKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function isCountdownReview(value: unknown): value is FocusReview {
  if (!hasKeys(value, ['runId', 'rounds', 'checkElapsed']) || typeof value.runId !== 'string'
    || !value.runId || typeof value.checkElapsed !== 'boolean'
    || !Array.isArray(value.rounds) || value.rounds.length !== 1) return false;
  const round: unknown = value.rounds[0];
  return hasKeys(round, ['round', 'activeMs', 'endedAt', 'studyDate', 'subject', 'topic', 'provenance', 'unfinished'])
    && round.round === 1 && typeof round.activeMs === 'number' && Number.isSafeInteger(round.activeMs)
    && round.activeMs >= 60_000 && round.activeMs <= 240 * 60_000 && round.activeMs % 60_000 === 0
    && typeof round.endedAt === 'number' && Number.isSafeInteger(round.endedAt) && round.endedAt >= round.activeMs
    && typeof round.studyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(round.studyDate)
    && typeof round.subject === 'string' && typeof round.topic === 'string'
    && ['observed', 'completed-while-away', 'recovered'].some(key => key === round.provenance)
    && round.unfinished === false;
}

function isState(value: unknown): value is State {
  return hasKeys(value, ['version', 'active', 'pending']) && value.version === 1
    && ((isFocusRun(value.active) && value.active.config.mode === 'countdown' && value.pending === null)
      || (value.active === null && isCountdownReview(value.pending)));
}

// Synthetic fixture only; it never opens the app's Focus or study stores.
const DB = 'qa-focus-pending-review';
const STORE = 'fixture';
const KEY = 'countdown';
let putRequests = 0;
let completedPuts = 0;

async function access(decide?: (old: State | null) => State | null, abortAfterPut = false) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<{ committed: boolean; state: State | null }>((resolve, reject) => {
      const tx = db.transaction(STORE, decide ? 'readwrite' : 'readonly');
      const store = tx.objectStore(STORE);
      let state: State | null = null;
      let wrote = false;
      let failure: unknown;
      tx.onabort = () => {
        if (failure) reject(failure);
        else resolve({ committed: false, state: null });
      };
      tx.oncomplete = () => {
        if (wrote) completedPuts += 1;
        resolve({ committed: true, state });
      };
      const read = store.get(KEY);
      read.onsuccess = () => {
        try {
          if (read.result !== undefined && !isState(read.result)) throw new Error('Invalid fixture state.');
          state = read.result ?? null;
          const next = decide?.(state);
          if (next == null) return;
          if (!isState(next)) throw new Error('Invalid fixture replacement.');
          const put = store.put(next, KEY);
          putRequests += 1;
          wrote = true;
          state = next;
          // Success of the request is not a commit. Inject a voluntary normal
          // transaction abort here and prove no visible acknowledgement escaped.
          if (abortAfterPut) put.onsuccess = () => tx.abort();
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

export async function start(runId: string, epochMs: number) {
  const active = startFocusTimer(runId, { mode: 'countdown', minutes: 25 }, epochMs,
    { subject: 'Fictional focus', topic: 'Local pending-review QA' });
  return access(old => {
    if (old !== null) throw new Error('Expected a disposable empty profile.');
    return { version: 1, active, pending: null };
  });
}

export async function reconcile(runId: string, revision: number, epochMs: number, abort = false) {
  const result = await access(current => {
    if (!current?.active) return null;
    const next = transitionFocusTimer(current.active, { id: runId, revision }, { type: 'tick' },
      { kind: 'recovery', epochMs });
    return next.kind === 'review' ? { version: 1, active: null, pending: next.review } : null;
  }, abort);
  if (!result.committed) return false;
  const readback = await access();
  if (readback.committed && readback.state?.pending?.runId === runId) {
    render(readback.state.pending);
    return true;
  }
  return false;
}

function render(pending: FocusReview | null) {
  document.querySelector<HTMLElement>('#status')!.textContent = pending ? 'Session finished · Review' : '';
}

export async function restore() {
  const result = await access();
  if (result.committed) render(result.state?.pending ?? null);
  return result;
}

export function counters() { return { putRequests, completedPuts }; }
