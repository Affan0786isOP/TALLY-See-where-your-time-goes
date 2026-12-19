import { isStudyDate } from '../domain/calendar';
import { isFocusRun } from '../domain/focusRunValidation';
import type { FocusConfig, FocusReview, FocusRun } from '../domain/focusTimer';
import { createFocusDatabase } from './focusDatabase';

export type FocusPayload = { kind: 'idle' }
  | { kind: 'active'; run: FocusRun }
  | { kind: 'pending'; mode: FocusConfig['mode']; review: FocusReview };
export type FocusSnapshot = { schemaVersion: 1; generation: number; data: FocusPayload };

const empty: FocusSnapshot = { schemaVersion: 1, generation: 0, data: { kind: 'idle' } };
const MAX_EPOCH = Date.UTC(9999, 11, 31, 23, 59, 59, 999);
const keys = (value: unknown, expected: readonly string[]): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Reflect.ownKeys(value).length === expected.length
  && expected.every(key => Object.getOwnPropertyDescriptor(value, key)?.enumerable === true
    && Object.hasOwn(Object.getOwnPropertyDescriptor(value, key)!, 'value'));
const whole = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;

function isReview(value: unknown): value is FocusReview {
  if (!keys(value, ['runId', 'rounds', 'checkElapsed']) || typeof value.runId !== 'string' || !value.runId
    || typeof value.checkElapsed !== 'boolean' || !Array.isArray(value.rounds)
    || value.rounds.length > 12 || Reflect.ownKeys(value.rounds).length !== value.rounds.length + 1) return false;
  return Array.from({ length: value.rounds.length }).every((_, index) => {
    const property = Object.getOwnPropertyDescriptor(value.rounds, String(index));
    const round: unknown = property?.value;
    return property?.enumerable === true
      && keys(round, ['round', 'activeMs', 'endedAt', 'studyDate', 'subject', 'topic', 'provenance', 'unfinished'])
      && round.round === index + 1 && whole(round.activeMs, 1, MAX_EPOCH)
      && whole(round.endedAt, 0, MAX_EPOCH) && isStudyDate(round.studyDate)
      && typeof round.subject === 'string' && typeof round.topic === 'string'
      && ['observed', 'completed-while-away', 'recovered'].some(choice => choice === round.provenance)
      && typeof round.unfinished === 'boolean' && (!round.unfinished || index === (value.rounds as unknown[]).length - 1);
  });
}

export function isFocusSnapshot(value: unknown): value is FocusSnapshot {
  if (!keys(value, ['schemaVersion', 'generation', 'data']) || value.schemaVersion !== 1
    || !whole(value.generation, 1, Number.MAX_SAFE_INTEGER)) return false;
  const { data } = value;
  if (keys(data, ['kind'])) return data.kind === 'idle';
  if (keys(data, ['kind', 'run'])) return data.kind === 'active' && isFocusRun(data.run);
  return keys(data, ['kind', 'mode', 'review']) && data.kind === 'pending'
    && (data.mode === 'countdown' || data.mode === 'stopwatch' || data.mode === 'pomodoro') && isReview(data.review);
}

function identity(data: FocusPayload) {
  switch (data.kind) {
    case 'idle': return '';
    case 'active': return data.run.id + ':' + data.run.revision;
    case 'pending': return data.review.runId;
  }
}
export function sameFocusAuthority(left: FocusSnapshot, right: FocusSnapshot) {
  return left.generation === right.generation && left.data.kind === right.data.kind && identity(left.data) === identity(right.data);
}

type Change = { kind: 'stale' | 'unchanged' | 'applied'; snapshot: FocusSnapshot };

/**
 * Separate Focus-only authority. The retained idle generation is a fence:
 * commands observed before discard/reset cannot create or resurrect a run.
 * No method in this adapter reads or writes study records, settings or backups.
 */
export function createFocusTimerStore(factory: IDBFactory | undefined) {
  // JavaScript deadlines bound how long visible UI waits. They cannot prove
  // cancellation or advance while the browser suspends our event loop.
  const db = createFocusDatabase(factory, isFocusSnapshot, { openMs: 2000, transactionMs: 2000 });
  return {
    async read() {
      const result = await db.read();
      return result.status === 'committed' ? { ...result, value: result.value ?? empty } : result;
    },
    update(expected: FocusSnapshot, derive: (current: FocusPayload) => FocusPayload | null) {
      return db.transact<Change>((stored) => {
        const snapshot = stored ?? empty;
        if (!sameFocusAuthority(snapshot, expected) || snapshot.generation === Number.MAX_SAFE_INTEGER) {
          return { kind: 'unchanged', result: { kind: 'stale', snapshot } };
        }
        const data = derive(snapshot.data);
        if (data === null) return { kind: 'unchanged', result: { kind: 'unchanged', snapshot } };
        const next: FocusSnapshot = { schemaVersion: 1, generation: expected.generation + 1, data };
        return { kind: 'put', next, result: { kind: 'applied', snapshot: next } };
      });
    },
  };
}
