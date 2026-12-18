import { isStudyDate } from './calendar';
import { whole } from './session';

// 5.9 B1 / 6A: stable id, trimmed name, subject label, local exam date.
export interface Exam {
  id: string;
  name: string;
  subject: string;
  examDate: string;
}

export interface ExamDraft {
  name: string;
  subject: string;
  examDate: string;
}

export type ExamErrors = Partial<Record<keyof ExamDraft, string>>;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX = 60;
const length = (text: string) => [...text].length;
const clean = (text: string) => text.trim().replace(/\s+/g, ' ');

// 5.10: shape only. Create-only rules (not in the past) never apply to saved exams, and there is no date ceiling.
export function isExam(value: unknown): value is Exam {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<Exam>;
  return typeof e.id === 'string' && UUID.test(e.id)
    && typeof e.name === 'string' && e.name === e.name.trim() && whole(length(e.name), MAX)
    && typeof e.subject === 'string' && e.subject === e.subject.trim() && length(e.subject) <= MAX
    && isStudyDate(e.examDate);
}

// null means the stored value is unsupported; the caller must keep it untouched rather than overwrite it.
export function parseExams(value: unknown): Exam[] | null {
  if (!Array.isArray(value) || !value.every(isExam)) return null;
  return new Set(value.map((e) => e.id)).size === value.length ? value : null;
}

// Calendar-day difference of local date keys; UTC arithmetic avoids DST skew.
export function daysUntil(examDate: string, today: string): number {
  return Math.round((Date.parse(examDate + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86_400_000);
}

export function countdownLabel(days: number): string {
  if (days < 0) return 'Past';
  if (days === 0) return 'Today';
  return days === 1 ? '1 day left' : `${days} days left`;
}

const byDate = (a: Exam, b: Exam) =>
  a.examDate.localeCompare(b.examDate) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function nextExam(exams: readonly Exam[], today: string): Exam | null {
  return exams.filter((e) => e.examDate >= today).sort(byDate)[0] ?? null;
}

export function sortExams(exams: readonly Exam[], today: string): Exam[] {
  const upcoming = exams.filter((e) => e.examDate >= today).sort(byDate);
  const past = exams.filter((e) => e.examDate < today).sort((a, b) => byDate(b, a));
  return [...upcoming, ...past];
}

// `original` is set when editing: an unchanged past date stays valid so the name can still be corrected.
export function validateExam(
  draft: ExamDraft,
  today: string,
  original?: Exam,
): { ok: true; value: ExamDraft } | { ok: false; errors: ExamErrors } {
  const name = clean(draft.name);
  const subject = clean(draft.subject);
  const errors: ExamErrors = {};
  if (!name) errors.name = 'Exam name is required.';
  else if (length(name) > MAX) errors.name = 'Use 60 characters or fewer for the exam name.';
  if (length(subject) > MAX) errors.subject = 'Use 60 characters or fewer for the subject.';
  if (!draft.examDate) errors.examDate = 'Exam date is required.';
  else if (!isStudyDate(draft.examDate)) errors.examDate = 'Enter a real date.';
  else if (draft.examDate < today && draft.examDate !== original?.examDate) errors.examDate = 'Exam date must be today or later.';
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, subject, examDate: draft.examDate } };
}
