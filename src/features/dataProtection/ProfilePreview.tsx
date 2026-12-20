import { useId, useState } from 'react';
import { formatDuration } from '../../domain/week';
import type { AuthorityData } from '../../storage/studyAuthorityModel';
import './restore-preview.css';

export type ProfilePreviewProps = {
  snapshot: AuthorityData;
  destination: string;
};

const PAGE_SIZE = 5;

const themeLabels: Record<AuthorityData['theme'], string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

function paginate<T>(items: readonly T[], requestedPage: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(0, requestedPage), totalPages - 1);
  const start = page * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, total);
  return {
    page,
    totalPages,
    start,
    end,
    slice: items.slice(start, end),
  };
}

function PaginationControls({
  label,
  page,
  totalPages,
  start,
  end,
  total,
  onPageChange,
}: {
  label: string;
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (total <= PAGE_SIZE) return null;

  return (
    <nav className="restore-preview__actions" aria-label={label}>
      <p>
        Showing {start + 1}–{end} of {total} (Page {page + 1} of {totalPages})
      </p>
      <button
        type="button"
        className="text-button"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </button>
      <button
        type="button"
        className="text-button"
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

/**
 * Read-only preview of exact Study data before an opt-in profile copy.
 * Performs no storage access and renders no confirmation action.
 */
export function ProfilePreview({ snapshot, destination }: ProfilePreviewProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const [sessionPage, setSessionPage] = useState(0);
  const [examPage, setExamPage] = useState(0);

  const pagedSessions = paginate(snapshot.sessions, sessionPage);
  const pagedExams = paginate(snapshot.exams, examPage);

  return (
    <section className="restore-preview" aria-labelledby={titleId}>
      <header>
        <h2 id={titleId}>Review your copy</h2>
      </header>

      <p>TALLY will create a separate local profile. Your original records stay in place. Changes do not sync between profiles. Nothing will be deleted or overwritten.</p>

      <div className="restore-preview__reviews">
        <h3>Snapshot summary</h3>
        <dl>
          <div>
            <dt>Destination</dt>
            <dd>{destination}</dd>
          </div>
          <div>
            <dt>Weekly goal</dt>
            <dd>{formatDuration(snapshot.goalMinutes)}</dd>
          </div>
          <div>
            <dt>Theme</dt>
            <dd>{themeLabels[snapshot.theme]}</dd>
          </div>
          <div>
            <dt>Saved sessions</dt>
            <dd>{snapshot.sessions.length}</dd>
          </div>
          <div>
            <dt>Exams</dt>
            <dd>{snapshot.exams.length}</dd>
          </div>
        </dl>
      </div>

      {snapshot.sessions.length === 0 ? (
        <p>No saved sessions in this snapshot.</p>
      ) : (
        <details>
          <summary>Saved sessions ({snapshot.sessions.length})</summary>
          <div className="history-day">
            <ul>
              {pagedSessions.slice.map((session) => (
                <li key={session.id}>
                  <div className="history-what">
                    <span className="history-subject">{session.subject}</span>
                    {session.topic && <span className="history-topic">{session.topic}</span>}
                  </div>
                  <div className="history-meta">
                    <span>{formatDuration(session.minutes)}</span>
                    <time dateTime={session.studyDate}>{session.studyDate}</time>
                    <span>Confidence {session.confidence}/5</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <PaginationControls
            label="Saved sessions pagination"
            page={pagedSessions.page}
            totalPages={pagedSessions.totalPages}
            start={pagedSessions.start}
            end={pagedSessions.end}
            total={snapshot.sessions.length}
            onPageChange={setSessionPage}
          />
        </details>
      )}

      {snapshot.exams.length === 0 ? (
        <p>No exams in this snapshot.</p>
      ) : (
        <details>
          <summary>Exams ({snapshot.exams.length})</summary>
          <div className="history-day">
            <ul>
              {pagedExams.slice.map((exam) => (
                <li key={exam.id}>
                  <div className="history-what">
                    <span className="history-subject">{exam.name}</span>
                    {exam.subject && <span className="history-topic">{exam.subject}</span>}
                  </div>
                  <div className="history-meta">
                    <time dateTime={exam.examDate}>{exam.examDate}</time>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <PaginationControls
            label="Exams pagination"
            page={pagedExams.page}
            totalPages={pagedExams.totalPages}
            start={pagedExams.start}
            end={pagedExams.end}
            total={snapshot.exams.length}
            onPageChange={setExamPage}
          />
        </details>
      )}
    </section>
  );
}
