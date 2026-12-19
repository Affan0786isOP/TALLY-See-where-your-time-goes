import { isStudyDate } from './calendar';
import { subjectKey } from './entry';
import { nextExam, type Exam } from './exam';
import type { PeriodComparisonSource } from './periodComparison';
import { dueSubjects, type DueSubject } from './reminders';

export type RevisionExamSource =
  | { kind: 'confirmed-exams'; exams: readonly Exam[] }
  | { kind: 'unavailable' };

type RevisionExamContext =
  | { kind: 'unavailable' }
  | { kind: 'nothing-due' }
  | { kind: 'due'; subject: DueSubject; matchingExam: Exam | null };

/** Context only. The established gap-based ranking selects the subject before
 * any exam is considered. This source contract does not verify storage itself. */
export function revisionExamContext(
  sessions: PeriodComparisonSource,
  exams: RevisionExamSource,
  today: string,
): RevisionExamContext {
  if (!isStudyDate(today) || sessions.kind !== 'confirmed-sessions' || exams.kind !== 'confirmed-exams') {
    return { kind: 'unavailable' };
  }
  const first = dueSubjects(sessions.sessions, today)[0];
  if (!first) return { kind: 'nothing-due' };

  const matchingExam = nextExam(exams.exams.filter(exam => subjectKey(exam.subject) === first.key), today);
  return { kind: 'due', subject: first, matchingExam };
}
