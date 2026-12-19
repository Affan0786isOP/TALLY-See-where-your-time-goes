import { projectCurrentBackupPrimary } from '../domain/backupPrimary';
import type { AuthorityResult } from './authorityTransaction';
import type { ProfileState } from './profileModel';
import type { AuthorityData, AuthorityState } from './studyAuthorityModel';

type Destination = {
  read(): Promise<AuthorityResult<AuthorityState | ProfileState>>;
  initialize(id: string, data: AuthorityData): Promise<AuthorityResult<AuthorityState | ProfileState>>;
};
export type CopySource = { kind: 'read'; raw: string; recovery: 'absent' | 'present' }
  | { kind: 'unavailable' };

type Failure =
  | 'source-unavailable' | 'source-unsupported' | 'destination-not-empty' | 'destination-unavailable'
  | 'invalid-confirmation' | 'preview-required' | 'source-changed' | 'copy-unconfirmed'
  | 'source-changed-after-write' | 'operation-in-progress';
type Refused = { status: 'refused'; reason: Failure };
type Preview = { status: 'preview'; id: string; sessions: number; exams: number; goalMinutes: number; theme: AuthorityData['theme']; snapshot: AuthorityData };
type Copied = { status: 'copied'; destinationProfile: string };

const refused = (reason: Failure): Refused => ({ status: 'refused', reason });
const own = (base: Record<string, unknown>, key: string) => Object.hasOwn(base, key);
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function hasOnly(value: unknown, keys: readonly string[]) {
  return record(value) && Reflect.ownKeys(value).every(key => typeof key === 'string' && keys.includes(key));
}

/** Copy only a supported whole profile, not a valid subset of invalid source
 * material. No timer/rescue/restore bytes, unknown metadata, or merge. */
function project(raw: string): AuthorityData | null {
  if (!raw || raw.length > 5_000_000) return null;
  try {
    const input: unknown = JSON.parse(raw);
    if (!record(input) || !hasOnly(input, ['schemaVersion', 'sessions', 'exams', 'goalMinutes', 'theme', 'timer'])
      || (own(input, 'timer') && input.timer !== null) || !Array.isArray(input.sessions)
      || !input.sessions.every(s => hasOnly(s, ['id', 'studyDate', 'createdAt', 'subject', 'topic', 'minutes', 'confidence']))
      || (own(input, 'exams') && (!Array.isArray(input.exams)
        || !input.exams.every(exam => hasOnly(exam, ['id', 'name', 'subject', 'examDate']))))) return null;
    const parsed = projectCurrentBackupPrimary(input);
    if (parsed.kind !== 'current-primary-candidate') return null;
    return { schemaVersion: 1, ...parsed.data };
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

function readbackIsExact(state: AuthorityState | ProfileState, profile: string, data: AuthorityData) {
  if (state.version === 2 && (state.focus.run !== null || state.focus.pending.length > 0)) return false;
  return state.stamp.profile === profile && state.stamp.epoch === 0 && state.stamp.revision === 0
    && state.receipts.length === 0 && JSON.stringify(project(JSON.stringify(state.data))) === JSON.stringify(data);
}

/** QA candidate only for an explicitly selected, separate versioned profile.
 * No cross-store lock, legacy writer fence, automatic recovery, or real
 * migration. Source reader never receives a write callback, and no caller
 * should treat a copied result as permission to switch the running App. */
export function createExplicitStudyAuthorityCopy(
  observeSource: () => CopySource,
  destination: Destination,
  newId: () => string,
) {
  let active: { id: string; raw: string; data: AuthorityData } | null = null;
  let busy = false;

  function source(): CopySource {
    try { return observeSource(); }
    catch { return { kind: 'unavailable' }; }
  }

  async function requireEmpty(): Promise<Refused | null> {
    const result = await destination.read();
    if (result.status === 'uninitialized') return null;
    return refused(result.status === 'committed' ? 'destination-not-empty' : 'destination-unavailable');
  }

  async function preview(): Promise<Preview | Refused> {
    if (busy) return refused('operation-in-progress');
    busy = true;
    active = null;
    try {
      const first = source();
      if (first.kind !== 'read') return refused('source-unavailable');
      const data = first.recovery === 'absent' ? project(first.raw) : null;
      if (!data) return refused('source-unsupported');
      const blocked = await requireEmpty();
      if (blocked) return blocked;
      const id = newId();
      if (!/^[a-z0-9-]{1,96}$/.test(id)) return refused('source-unavailable');
      active = { id, raw: first.raw, data };
      return { status: 'preview', id, snapshot: structuredClone(data), sessions: data.sessions.length, exams: data.exams.length,
        goalMinutes: data.goalMinutes, theme: data.theme };
    } catch { return refused('destination-unavailable'); }
    finally { busy = false; }
  }

  async function confirm(id: string, consent: string): Promise<Copied | Refused> {
    if (busy) return refused('operation-in-progress');
    if (!active) return refused('preview-required');
    if (id !== active.id || consent !== 'COPY') return refused('invalid-confirmation');
    const intent = active;
    active = null; // never silently retry a started intention, even on uncertainty
    busy = true;
    let attempted = false;
    try {
      const blocked = await requireEmpty();
      if (blocked) return blocked;
      const latest = source();
      if (latest.kind !== 'read') return refused('source-unavailable');
      if (latest.recovery !== 'absent' || latest.raw !== intent.raw) return refused('source-changed');
      attempted = true;
      // No other callback/await between the exact source check and calling
      // initialize. That async transaction still cannot fence a legacy writer.
      const result = await destination.initialize(intent.id, intent.data);
      if (result.status === 'blocked' && result.reason === 'already-initialized') return refused('destination-not-empty');
      if (result.status !== 'committed') return refused('copy-unconfirmed');
      const target = await destination.read();
      if (target.status !== 'committed' || !readbackIsExact(target.value, intent.id, intent.data)) {
        return refused('copy-unconfirmed');
      }
      const after = source();
      if (after.kind !== 'read' || after.recovery !== 'absent' || after.raw !== intent.raw) {
        // The isolated candidate may exist. No retry, deletion, overwrite,
        // source rollback or activation is authorized by this result.
        return refused('source-changed-after-write');
      }
      return { status: 'copied', destinationProfile: intent.id };
    } catch { return refused(attempted ? 'copy-unconfirmed' : 'destination-unavailable'); }
    finally { busy = false; }
  }

  return { preview, confirm, cancel: () => { if (!busy) active = null; } };
}
