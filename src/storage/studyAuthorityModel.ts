import { projectCurrentBackupPrimary } from '../domain/backupPrimary';
import type { Exam } from '../domain/exam';
import type { Session } from '../domain/session';

export type AuthorityData = {
  schemaVersion: 1;
  sessions: readonly Session[];
  goalMinutes: number;
  exams: readonly Exam[];
  theme: 'system' | 'light' | 'dark';
};

export type AuthorityStamp = { profile: string; epoch: number; revision: number };
export type AuthorityCommand =
  | { kind: 'add-session' | 'edit-session'; session: Session }
  | { kind: 'delete-session'; id: string }
  | { kind: 'add-exam' | 'edit-exam'; exam: Exam }
  | { kind: 'delete-exam'; id: string }
  | { kind: 'set-goal'; minutes: number }
  | { kind: 'set-theme'; theme: AuthorityData['theme'] }
  | { kind: 'reset'; confirmation: 'clear-study-profile' };
export type AuthorityRequest = { token: string; expected: AuthorityStamp; command: AuthorityCommand };
export type AuthorityReceipt = {
  token: string;
  effect: AuthorityCommand['kind'];
  before: AuthorityStamp;
  after: AuthorityStamp;
};
export type AuthorityState = {
  version: 1;
  stamp: AuthorityStamp;
  data: AuthorityData;
  receipts: AuthorityReceipt[];
};

export const maxProofs = 64;
const commandKinds = new Set<string>([
  'add-session', 'edit-session', 'delete-session', 'add-exam', 'edit-exam', 'delete-exam',
  'set-goal', 'set-theme', 'reset',
]);

const blank = (): AuthorityData => ({ schemaVersion: 1, sessions: [], exams: [], goalMinutes: 600, theme: 'system' });
const opaque = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,96}$/.test(v);
const index = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function exact(v: unknown, fields: readonly string[]): v is Record<string, unknown> {
  return record(v) && Reflect.ownKeys(v).length === fields.length && fields.every(key => Object.hasOwn(v, key));
}

export function sameAuthorityStamp(a: AuthorityStamp, b: AuthorityStamp) {
  return a.profile === b.profile && a.epoch === b.epoch && a.revision === b.revision;
}

function isStamp(v: unknown): v is AuthorityStamp {
  return exact(v, ['profile', 'epoch', 'revision']) && opaque(v.profile) && index(v.epoch) && index(v.revision);
}

function exactSession(v: unknown) {
  if (!record(v)) return false;
  const keys = ['id', 'studyDate', 'createdAt', 'subject', 'minutes', 'confidence'];
  if (Object.hasOwn(v, 'topic')) {
    if (typeof v.topic !== 'string') return false;
    keys.push('topic');
  }
  return exact(v, keys);
}

function validData(v: unknown): v is AuthorityData {
  if (!exact(v, ['schemaVersion', 'sessions', 'goalMinutes', 'exams', 'theme'])
    || !Array.isArray(v.sessions) || !Array.isArray(v.exams)
    || !Array.from(v.sessions).every(exactSession)
    || !Array.from(v.exams).every(e => exact(e, ['id', 'name', 'subject', 'examDate']))) return false;
  return projectCurrentBackupPrimary(v).kind === 'current-primary-candidate';
}

export function nextStamp(before: AuthorityStamp, effect: string): AuthorityStamp | null {
  if (effect === 'reset' || effect === 'restore' || effect === 'undo-restore') {
    return before.epoch < Number.MAX_SAFE_INTEGER
      ? { profile: before.profile, epoch: before.epoch + 1, revision: 0 } : null;
  }
  return before.revision < Number.MAX_SAFE_INTEGER ? { ...before, revision: before.revision + 1 } : null;
}

function isReceipt(v: unknown): v is AuthorityReceipt {
  if (!exact(v, ['token', 'effect', 'before', 'after']) || !opaque(v.token)
    || typeof v.effect !== 'string' || !commandKinds.has(v.effect)
    || !isStamp(v.before) || !isStamp(v.after)) return false;
  const next = nextStamp(v.before, v.effect as AuthorityCommand['kind']);
  return next !== null && sameAuthorityStamp(next, v.after);
}

/** Fail closed on unknown versions or invalid bytes. No repair or partial data. */
export function isAuthorityState(v: unknown): v is AuthorityState {
  if (!exact(v, ['version', 'stamp', 'data', 'receipts']) || v.version !== 1
    || !isStamp(v.stamp) || !validData(v.data) || !Array.isArray(v.receipts)
    || v.receipts.length > maxProofs || !Array.from(v.receipts).every(isReceipt)) return false;
  const receipts: AuthorityReceipt[] = v.receipts;
  if (receipts.length === 0) return v.stamp.epoch === 0 && v.stamp.revision === 0;
  const first = receipts[0]!;
  if (receipts.length < maxProofs && (first.before.epoch !== 0 || first.before.revision !== 0)) return false;
  const tokens = new Set(receipts.map(receipt => receipt.token));
  return tokens.size === receipts.length && sameAuthorityStamp(v.stamp, receipts.at(-1)!.after)
    && receipts.every((receipt, i) => i === 0 || sameAuthorityStamp(receipt.before, receipts[i - 1]!.after));
}

export function createAuthorityState(profile: string, initial: AuthorityData = blank()): AuthorityState | null {
  const state: AuthorityState = { version: 1, stamp: { profile, epoch: 0, revision: 0 }, data: initial, receipts: [] };
  return isAuthorityState(state) ? state : null;
}

function updateRows<T extends { id: string }>(rows: readonly T[], row: T, edit: boolean): readonly T[] | null {
  if (!record(row) || typeof row.id !== 'string' || rows.some(item => item.id === row.id) !== edit) return null;
  return edit ? rows.map(item => item.id === row.id ? row : item) : [...rows, row];
}

function deleteRow<T extends { id: string }>(rows: readonly T[], id: string): readonly T[] | null {
  const reduced = rows.filter(row => row.id !== id);
  return reduced.length === rows.length ? null : reduced;
}

function apply(data: AuthorityData, command: AuthorityCommand): AuthorityData | null {
  switch (command.kind) {
    case 'add-session': case 'edit-session': {
      const existing = record(command.session) ? data.sessions.find(row => row.id === command.session.id) : undefined;
      if (existing && existing.createdAt !== command.session.createdAt) return null;
      const sessions = updateRows(data.sessions, command.session, command.kind === 'edit-session');
      return sessions && { ...data, sessions };
    }
    case 'delete-session': {
      const sessions = deleteRow(data.sessions, command.id);
      return sessions && { ...data, sessions };
    }
    case 'add-exam': case 'edit-exam': {
      const exams = updateRows(data.exams, command.exam, command.kind === 'edit-exam');
      return exams && { ...data, exams };
    }
    case 'delete-exam': {
      const exams = deleteRow(data.exams, command.id);
      return exams && { ...data, exams };
    }
    case 'set-goal': return { ...data, goalMinutes: command.minutes };
    case 'set-theme': return { ...data, theme: command.theme };
    case 'reset': return command.confirmation === 'clear-study-profile' ? blank() : null;
    default: return null;
  }
}

type Refusal = 'stale' | 'duplicate-token' | 'invalid-command' | 'stamp-exhausted';
type Mutation = { kind: 'blocked'; reason: Refusal } | { kind: 'put'; next: AuthorityState; receipt: AuthorityReceipt };

export function planAuthorityMutation(state: AuthorityState, request: AuthorityRequest): Mutation {
  if (!isStamp(request.expected) || !opaque(request.token) || !record(request.command)
    || !commandKinds.has(request.command.kind)) return { kind: 'blocked', reason: 'invalid-command' };
  if (state.receipts.some(receipt => receipt.token === request.token)) return { kind: 'blocked', reason: 'duplicate-token' };
  if (!sameAuthorityStamp(state.stamp, request.expected)) return { kind: 'blocked', reason: 'stale' };
  const data = apply(state.data, request.command);
  if (!validData(data)) return { kind: 'blocked', reason: 'invalid-command' };
  const stamp = nextStamp(state.stamp, request.command.kind);
  if (!stamp) return { kind: 'blocked', reason: 'stamp-exhausted' };
  const receipt: AuthorityReceipt = {
    token: request.token, effect: request.command.kind, before: state.stamp, after: stamp,
  };
  return {
    kind: 'put', next: { version: 1, stamp, data, receipts: [...state.receipts, receipt].slice(-maxProofs) }, receipt,
  };
}

export type AuthorityProof = Pick<AuthorityReceipt, 'token' | 'effect' | 'before'>;

/** Lookup proves a matching committed operation, not whether a missing one
 * should be replayed. Tokens bind to one intent and are not reused by clients. */
export function findAuthorityReceipt(state: AuthorityState, proof: AuthorityProof): AuthorityReceipt | null {
  return state.receipts.find(r => r.token === proof.token && r.effect === proof.effect
    && sameAuthorityStamp(r.before, proof.before)) ?? null;
}

/** A token and operation kind alone cannot distinguish two edits to the same row.
 * Recompute from the snapshot captured when the editor opened. A later revision
 * requires reconciliation, never an automatic replay against the new revision. */
export function confirmsAuthorityMutation(before: AuthorityState, request: AuthorityRequest, observed: AuthorityState) {
  if (!isAuthorityState(before) || !isAuthorityState(observed)) return false;
  const planned = planAuthorityMutation(before, request);
  if (planned.kind !== 'put' || !sameAuthorityStamp(planned.next.stamp, observed.stamp)) return false;
  const { data, receipts } = planned.next;
  const actual = observed.data;
  return receipts.length === observed.receipts.length && receipts.every((receipt, i) => {
    const other = observed.receipts[i]!;
    return receipt.token === other.token && receipt.effect === other.effect
      && sameAuthorityStamp(receipt.before, other.before) && sameAuthorityStamp(receipt.after, other.after);
  }) && data.goalMinutes === actual.goalMinutes && data.theme === actual.theme
    && data.sessions.length === actual.sessions.length && data.sessions.every((row, i) => {
      const other = actual.sessions[i]!;
      return row.id === other.id && row.createdAt === other.createdAt && row.studyDate === other.studyDate
        && row.subject === other.subject && row.topic === other.topic && row.minutes === other.minutes
        && row.confidence === other.confidence;
    }) && data.exams.length === actual.exams.length && data.exams.every((row, i) => {
      const other = actual.exams[i]!;
      return row.id === other.id && row.name === other.name && row.subject === other.subject && row.examDate === other.examDate;
    });
}

export { apply as applyStudyCommand, validData as isAuthorityData, isStamp as isAuthorityStamp, opaque as isOperationId };
export const isStudyEffect = (value: string) => commandKinds.has(value);
