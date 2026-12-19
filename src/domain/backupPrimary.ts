import { validateBackupSessions } from './backupSessions';
import { parseExams, type Exam } from './exam';
import { whole, type Session } from './session';

const CURRENT_SCHEMA = 1;
// Same whole-minute range as the current primary storage reader/editor.
const MAX_GOAL_MINUTES = 10_080;
const REQUIRED_FIELDS = ['sessions', 'goalMinutes', 'theme'] as const;

type Theme = 'system' | 'light' | 'dark';
type PrimaryBusinessData = {
  sessions: readonly Session[];
  goalMinutes: number;
  exams: readonly Exam[];
  theme: Theme;
};

type SessionRejection = Extract<ReturnType<typeof validateBackupSessions>, { kind: 'invalid-session-list' }>;
type Result =
  | { kind: 'current-primary-candidate'; schemaVersion: typeof CURRENT_SCHEMA; data: PrimaryBusinessData }
  | { kind: 'blocked'; reason: 'not-an-object' | 'unversioned-schema' | 'unsupported-schema' | 'invalid-goal' | 'invalid-theme' | 'invalid-exams' }
  | { kind: 'blocked'; reason: 'missing-field'; field: (typeof REQUIRED_FIELDS)[number] }
  | { kind: 'blocked'; reason: 'invalid-sessions'; sessions: SessionRejection };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isTheme = (value: unknown): value is Theme => value === 'system' || value === 'light' || value === 'dark';

const selectExam = ({ id, name, subject, examDate }: Exam): Exam => ({ id, name, subject, examDate });

/**
 * Validate and copy the supported primary business fields only. An
 * unversioned/unsupported primary requires a separate migration decision.
 * This is not a backup format, a Focus validator, or a restore decision.
 */
export function projectCurrentBackupPrimary(input: unknown): Result {
  if (!isRecord(input)) return { kind: 'blocked', reason: 'not-an-object' };
  if (!Object.hasOwn(input, 'schemaVersion')) return { kind: 'blocked', reason: 'unversioned-schema' };
  if (input.schemaVersion !== CURRENT_SCHEMA) return { kind: 'blocked', reason: 'unsupported-schema' };
  for (const field of REQUIRED_FIELDS) {
    if (!Object.hasOwn(input, field)) return { kind: 'blocked', reason: 'missing-field', field };
  }

  const sessions = validateBackupSessions(input.sessions);
  if (sessions.kind === 'invalid-session-list') return { kind: 'blocked', reason: 'invalid-sessions', sessions };
  if (!whole(input.goalMinutes, MAX_GOAL_MINUTES)) return { kind: 'blocked', reason: 'invalid-goal' };
  if (!isTheme(input.theme)) return { kind: 'blocked', reason: 'invalid-theme' };

  // The current storage adapter allows the optional exams field to be absent.
  // An explicit malformed value is not an empty profile; reject it as a unit.
  let exams: Exam[] | null = [];
  if (Object.hasOwn(input, 'exams')) {
    const rawExams = input.exams;
    exams = parseExams(Array.isArray(rawExams) ? Array.from(rawExams) : rawExams);
  }
  if (exams === null) return { kind: 'blocked', reason: 'invalid-exams' };

  return {
    kind: 'current-primary-candidate', schemaVersion: CURRENT_SCHEMA,
    data: {
      sessions: sessions.sessions,
      goalMinutes: input.goalMinutes,
      exams: exams.map(selectExam),
      theme: input.theme,
    },
  };
}
