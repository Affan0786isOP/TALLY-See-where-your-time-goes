import { normalizeSubject } from '../../domain/entry';
import type { Session } from '../../domain/session';

export interface Criteria { subject: string; from: string; to: string }

export const NO_CRITERIA: Criteria = { subject: '', from: '', to: '' };
export const RANGE_ERROR = 'Start date must be on or before end date.';

export const rangeInvalid = (c: Criteria) => c.from !== '' && c.to !== '' && c.from > c.to;

// Spaces alone are no restriction (F4-11).
export const isFiltered = (c: Criteria, query: string) =>
  c.subject !== '' || c.from !== '' || c.to !== '' || query.trim() !== '';

// 4.5: subject, inclusive local dates and a trimmed, case-insensitive substring of subject or topic.
export function filterSessions(sessions: readonly Session[], c: Criteria, query: string): Session[] {
  const subject = normalizeSubject(c.subject).toLowerCase();
  const needle = query.trim().toLowerCase();
  return sessions.filter((s) =>
    (!subject || normalizeSubject(s.subject).toLowerCase() === subject)
    && (!c.from || s.studyDate >= c.from)
    && (!c.to || s.studyDate <= c.to)
    && (!needle || s.subject.toLowerCase().includes(needle) || (s.topic ?? '').toLowerCase().includes(needle)));
}
