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
    </div>
  );
}
