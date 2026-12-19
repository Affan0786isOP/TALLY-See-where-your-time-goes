import { formatDateLong } from '../../../src/domain/calendar';
import type { PeriodComparisonSource } from '../../../src/domain/periodComparison';
import { revisionExamContext, type RevisionExamSource } from '../../../src/domain/revisionExamContext';

export function Preview({ sessions, exams, today }: {
  sessions: PeriodComparisonSource;
  exams: RevisionExamSource;
  today: string;
}) {
  const context = revisionExamContext(sessions, exams, today);
  return (
    <section aria-label="Revision context preview">
      <h2>Revision context preview</h2>
      {context.kind === 'unavailable' ? <p>Saved study and exam records could not be verified. No revision context is shown.</p>
        : context.kind === 'nothing-due' ? <p>No revision gap was found in these saved sessions.</p>
        : (
          <>
            <p>{context.subject.subject} has the highest priority under the existing revision rule.</p>
            <details>
              <summary>Why this subject?</summary>
              <p>Last logged: <time dateTime={context.subject.date}>{formatDateLong(context.subject.date)}</time> ({context.subject.days} calendar days ago).</p>
              <p>The longest logged study gap comes first. Matching exams do not change the order.</p>
              {context.matchingExam && (
                <p>Matching exam: {context.matchingExam.name} on <time dateTime={context.matchingExam.examDate}>{formatDateLong(context.matchingExam.examDate)}</time>.</p>
              )}
              <p>Study logs do not measure exam readiness.</p>
            </details>
          </>
        )}
    </section>
  );
}
