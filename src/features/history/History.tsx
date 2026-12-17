import type { Session } from '../../domain/session';
import { formatDuration } from '../../domain/week';
import { dayText, groupByDay, sessionLabel } from './group';

interface Props {
  sessions: readonly Session[];
  today: string;
  /** Saved data could not be loaded, so an empty list is not the user's real history. */
  unavailable: boolean;
  onAdd: () => void;
  onEdit: (session: Session) => void;
  onMore: (session: Session) => void;
}

export function History({ sessions, today, unavailable, onAdd, onEdit, onMore }: Props) {
  if (unavailable) {
    return (
      <section className="history-empty">
        <h2>Saved sessions could not be shown</h2>
        <p>Your saved sessions could not be loaded, so nothing is listed here. See the notice above.</p>
      </section>
    );
  }
  if (sessions.length === 0) {
    return (
      <section className="history-empty">
        <h2>No sessions yet</h2>
        <p>Sessions you add will be listed here by day.</p>
        <button type="button" className="primary-button" onClick={onAdd}>Add your first session</button>
      </section>
    );
  }
  return (
    <>
      <p className="history-count">{sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}</p>
      {groupByDay(sessions).map((day) => (
        <section key={day.date} className="history-day" aria-labelledby={`day-${day.date}`}>
          <div className="history-day-head">
            <h2 id={`day-${day.date}`}>
              {day.date === today && 'Today · '}
              <time dateTime={day.date}>{dayText(day.date)}</time>
            </h2>
            <span className="history-total"><span className="sr-only">Total </span>{formatDuration(day.minutes)}</span>
          </div>
          <ul>
            {day.sessions.map((s) => (
              <li key={s.id}>
                <span className="history-what">
                  <span className="history-subject">{s.subject}</span>
                  {s.topic && <span className="history-topic">{s.topic}</span>}
                </span>
                <span className="history-meta">
                  <span>{s.minutes} min</span>
                  <span>Confidence {s.confidence}/5</span>
                </span>
                <span className="history-actions">
                  <button type="button" className="text-button row-edit" data-edit={s.id} aria-label={`Edit ${sessionLabel(s)}`} onClick={() => onEdit(s)}>Edit</button>
                  <button type="button" className="text-button row-more" data-more={s.id} aria-label={`More actions for ${sessionLabel(s)}`} onClick={() => onMore(s)}>More</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
