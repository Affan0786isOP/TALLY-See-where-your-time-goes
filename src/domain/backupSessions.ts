import { hasConflict, isSession, type Session } from './session';

const DETAIL_LIMIT = 5;
const DAILY_LIMIT = 1440;

type RowIssue = {
  index: number;
  code: 'invalid-session' | 'duplicate-id' | 'daily-minutes-exceeded';
};

type Result =
  | { kind: 'valid-session-list'; sessions: readonly Session[] }
  | { kind: 'invalid-session-list'; problemCount: number; problems: readonly (RowIssue | { code: 'not-an-array' })[] };

function selectSession({ id, studyDate, createdAt, subject, topic, minutes, confidence }: Session): Session {
  return { id, studyDate, createdAt, subject, ...(topic !== undefined ? { topic } : {}), minutes, confidence };
}

/**
 * Validate only an already-extracted list of session records, not a complete
 * backup. No partially valid records are returned. Diagnostic indices are zero-based.
 */
export function validateBackupSessions(input: unknown): Result {
  if (!Array.isArray(input)) return { kind: 'invalid-session-list', problemCount: 1, problems: [{ code: 'not-an-array' }] };

  // Array.from also examines sparse slots instead of silently skipping them.
  const rows = Array.from(input, (value: unknown) => isSession(value) ? selectSession(value) : null);
  const sessions = rows.filter((row): row is Session => row !== null);
  const conflict = hasConflict(sessions);
  if (sessions.length === rows.length && !conflict) return { kind: 'valid-session-list', sessions };

  // hasConflict controls acceptance. This pass explains those same conflicts
  // in input order while retaining only bounded, non-identifying details.
  let problemCount = 0;
  const problems: RowIssue[] = [];
  const add = (index: number, code: RowIssue['code']) => {
    problemCount += 1;
    if (problems.length < DETAIL_LIMIT) problems.push({ index, code });
  };
  const ids = new Set<string>();
  const totals = new Map<string, number>();
  for (const [index, row] of rows.entries()) {
    if (row === null) {
      add(index, 'invalid-session');
    } else if (conflict) {
      if (ids.has(row.id)) add(index, 'duplicate-id');
      ids.add(row.id);
      const before = totals.get(row.studyDate) ?? 0;
      const after = before + row.minutes;
      if (before <= DAILY_LIMIT && after > DAILY_LIMIT) add(index, 'daily-minutes-exceeded');
      totals.set(row.studyDate, after);
    }
  }
  return { kind: 'invalid-session-list', problemCount, problems };
}
