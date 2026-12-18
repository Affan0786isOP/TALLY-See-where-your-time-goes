import { formatDateLong, isStudyDate } from './calendar';
import type { Session } from './session';

export interface Draft {
  subject: string;
  topic: string;
  minutes: string;
  // 'invalid' marks a date the browser could not parse (kept distinct from blank).
  date: string;
  confidence: string;
}

// Visible order; the first invalid field takes focus (5.2).
export const FIELDS = ['subject', 'topic', 'minutes', 'date', 'confidence'] as const;
export type Field = (typeof FIELDS)[number];
export type Errors = Partial<Record<Field, string>>;
export type Entry = Pick<Session, 'studyDate' | 'subject' | 'minutes' | 'confidence'> & { topic?: string };

const DAY_MINUTES = 1440;
const codePoints = (value: string) => [...value].length;
export const normalizeSubject = (value: string) => value.trim().replace(/\s+/g, ' ');
export const subjectKey = (subject: string) => normalizeSubject(subject).toLowerCase();

let subjectOrder: Intl.Collator | undefined;

export function compareSubjectKeys(a: string, b: string): number {
  if (a === b) return 0;
  // Lowercase English letters have the same code point and English sort order.
  if (/^[a-z]+$/.test(a) && /^[a-z]+$/.test(b)) return a < b ? -1 : 1;
  subjectOrder ??= new Intl.Collator('en');
  const alphabetical = subjectOrder.compare(a, b);
  if (alphabetical) return alphabetical;

  // English collation can equate distinct keys, such as composed and decomposed accents.
  const left = [...a];
  const right = [...b];
  for (const [index, char] of left.entries()) {
    const difference = char.codePointAt(0)! - (right[index]?.codePointAt(0) ?? -1);
    if (difference) return difference;
  }
  return left.length - right.length;
}

export function validateDraft(
  draft: Draft,
  sessions: readonly Session[],
  today: string,
  editingId?: string,
): { ok: true; value: Entry } | { ok: false; errors: Errors } {
  const errors: Errors = {};

  const subject = normalizeSubject(draft.subject);
  if (!subject) errors.subject = 'Subject is required.';
  else if (codePoints(subject) > 60) errors.subject = 'Use 60 characters or fewer for the subject.';

  const topic = draft.topic.trim();
  if (codePoints(topic) > 120) errors.topic = 'Use 120 characters or fewer for the topic.';

  let minutes = 0;
  if (!draft.minutes.trim()) errors.minutes = 'Study duration is required.';
  else if (!/^[0-9]+$/.test(draft.minutes.trim()) || (minutes = Number(draft.minutes.trim())) < 1 || minutes > DAY_MINUTES) {
    errors.minutes = 'Enter a whole number from 1 to 1,440 minutes.';
  }

  if (!draft.date) errors.date = 'Study date is required.';
  else if (!isStudyDate(draft.date) || draft.date > today) {
    errors.date = `Enter a valid date from 1 January 2000 to ${formatDateLong(today)}.`;
  }

  if (!draft.confidence) errors.confidence = 'Select a confidence rating.';
  else if (!/^[1-5]$/.test(draft.confidence)) errors.confidence = 'Select a rating from 1 to 5.';

  // Cross-field check runs only once the inputs it needs are valid.
  if (!errors.minutes && !errors.date) {
    const used = sessions.filter((s) => s.studyDate === draft.date && s.id !== editingId).reduce((sum, s) => sum + s.minutes, 0);
    const left = DAY_MINUTES - used;
    if (minutes > left) {
      const room = left <= 0 ? 'No minutes remain on this date.' : `You can add up to ${left} more minute${left === 1 ? '' : 's'}.`;
      errors.minutes = `Total study time for this date cannot exceed 1,440 minutes. ${room}`;
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { studyDate: draft.date, subject, minutes, confidence: Number(draft.confidence), ...(topic ? { topic } : {}) },
  };
}

export function subjectLabels(sessions: readonly Session[]): Map<string, string> {
  const latest = new Map<string, Session>();
  for (const session of sessions) {
    const key = subjectKey(session.subject);
    const seen = latest.get(key);
    if (!seen || session.createdAt > seen.createdAt || (session.createdAt === seen.createdAt && session.id > seen.id)) {
      latest.set(key, session);
    }
  }
  return new Map([...latest].map(([key, session]) => [key, normalizeSubject(session.subject)]));
}

export function subjectSuggestions(sessions: readonly Session[], today?: string): string[] {
  const labels = subjectLabels(today === undefined ? sessions : sessions.filter((session) => session.studyDate <= today));
  return [...labels.keys()].sort(compareSubjectKeys).map((key) => labels.get(key)!);
}
