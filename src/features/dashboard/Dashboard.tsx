import { analytics } from '../../domain/analytics';
import { formatDuration, goalProgress, weekDates, weekMinutes } from '../../domain/week';
import type { Session } from '../../domain/session';

type Props = {
  sessions: readonly Session[];
  goalMinutes: number;
  today: string;
  // Saved sessions could not be loaded: say so instead of showing an empty week.
  unavailable: boolean;
  onEditGoal: () => void;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const parts = (key: string) => {
  const date = new Date(key + 'T00:00:00Z');
  return { day: date.getUTCDate(), month: MONTHS[date.getUTCMonth()]!, year: date.getUTCFullYear(), weekday: WEEKDAYS[date.getUTCDay()]! };
};
const shortDate = (key: string) => { const p = parts(key); return `${p.day} ${p.month} ${p.year}`; };
const dayLabel = (key: string) => { const p = parts(key); return `${p.weekday} ${p.day} ${p.month}`; };

function rangeText(from: string, to: string): string {
  const a = parts(from);
  const b = parts(to);
  if (a.year !== b.year) return `${shortDate(from)}–${shortDate(to)}`;
  if (a.month !== b.month) return `${a.day} ${a.month}–${b.day} ${b.month} ${b.year}`;
  return `${a.day}–${b.day} ${b.month} ${b.year}`;
}

const total = (minutes: number) => (minutes === 0 ? '0 h' : formatDuration(minutes));

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// Decorative: every value is also written out as text.
function Bar({ value, max }: { value: number; max: number }) {
  return (
    <svg className="bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="bar-track" width="100" height="8" />
      <rect className="bar-fill" width={max > 0 ? (100 * value) / max : 0} height="8" />
    </svg>
  );
}

export function Dashboard({ sessions, goalMinutes, today, unavailable, onEditGoal }: Props) {
  if (unavailable) {
    return (
      <section className="history-empty">
        <h2>Saved sessions could not be shown</h2>
        <p>Your saved sessions could not be loaded, so no progress is shown here. See the notice above.</p>
      </section>
    );
  }

  const dates = weekDates(today);
  const studied = weekMinutes(sessions, today);
  const progress = goalProgress(studied, goalMinutes);
  const { rows, lowest } = analytics(sessions, today);
  const widest = Math.max(0, ...rows.map((row) => row.minutes));

  return (
    <div className="dashboard">
      <section className="goal-card" aria-labelledby="week-title">
        <div className="section-head">
          <div>
            <h2 id="week-title">Your week</h2>
            <p className="muted">{rangeText(dates[0]!, today)} · Last 7 days</p>
          </div>
          <button type="button" className="text-button" onClick={onEditGoal}>Edit goal</button>
        </div>
        <p className="goal-total">
          <span className="metric">{total(studied)}</span> <span className="muted">of {total(goalMinutes)}</span>
          <span className="metric percent">{progress.percent}</span>
        </p>
        <div
          className={progress.reached ? 'progress reached' : 'progress'} role="progressbar" aria-label="Weekly goal progress"
          aria-valuemin={0} aria-valuemax={goalMinutes} aria-valuenow={Math.min(studied, goalMinutes)}
          aria-valuetext={`${progress.percent} · ${formatDuration(studied)} of ${formatDuration(goalMinutes)}`}
        >
          <div className="progress-fill" style={{ width: `${progress.fill}%` }} />
        </div>
        {progress.reached ? (
          <p className="goal-status reached"><Check />{studied > goalMinutes ? `Goal reached · ${formatDuration(studied - goalMinutes)} over` : 'Goal reached'}</p>
        ) : (
          <p className="goal-status">{total(progress.remaining)} short of your goal</p>
        )}
      </section>

      {lowest[0] && (
        <section aria-labelledby="weakest-title">
          <h2 id="weakest-title">Weakest subject</h2>
          <p className="weakest">
            <strong className="subject">{lowest[0].subject}</strong>
            <span className="muted">Lowest confidence · All time</span>
            <span>{lowest[0].rating}/5 on {shortDate(lowest[0].date)}</span>
          </p>
          {lowest.length > 1 && (
            <details className="confidence-ties">
              <summary>Others with the same low score ({lowest.length - 1})</summary>
              <ul>
                {lowest.slice(1).map(item => (
                  <li key={item.subject}>{item.subject} · {item.rating}/5 on {shortDate(item.date)}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      <section aria-labelledby="subjects-title">
        <h2 id="subjects-title" className="section-head">
          Study time by subject <span className="muted">Last 7 days</span>
        </h2>
        {rows.length === 0 ? (
          <p>{sessions.length === 0 ? 'Log your first session to see how your time adds up.' : 'No sessions in the last 7 days. Earlier sessions remain in History.'}</p>
        ) : (
          rows.map((row) => {
            const dayMax = Math.max(...row.daily);
            return (
              <details key={row.subject} className="subject-row">
                <summary>
                  <span className="subject">{row.subject}</span>
                  <span className="duration">{formatDuration(row.minutes)}</span>
                  <Bar value={row.minutes} max={widest} />
                </summary>
                <ul className="daily">
                  {dates.map((date, i) => (
                    <li key={date}>
                      <span>{dayLabel(date)}</span>
                      <span>{formatDuration(row.daily[i]!)}</span>
                      <Bar value={row.daily[i]!} max={dayMax} />
                    </li>
                  ))}
                </ul>
              </details>
            );
          })
        )}
      </section>
    </div>
  );
}
