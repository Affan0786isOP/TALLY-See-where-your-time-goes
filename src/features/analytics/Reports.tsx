import { useId, useMemo, useState } from 'react';
import { formatDateLong, isStudyDate } from '../../domain/calendar';
import { activityLevel } from '../../domain/dailyStudyActivity';
import type { Session } from '../../domain/session';
import type { WeekStart } from '../../domain/preferences';
import { activityCalendar, confidenceHistory, forecastStudyGoal, studyReport } from '../../domain/studyReports';
import type { StudyReportPeriod } from '../../domain/studyReports';
import { formatDuration } from '../../domain/week';
import './Reports.css';

type Props = { sessions: readonly Session[]; goalMinutes: number; today: string; weekStart?: WeekStart };

const confidenceText = (rating: number | null) => rating === null ? 'No ratings' : `${rating.toFixed(1)} / 5`;
const timeText = (minutes: number | null) => minutes === null || minutes === 0 ? 'No sessions' : formatDuration(minutes);
const dateRange = (from: string, through: string) => from === through
  ? formatDateLong(from)
  : `${formatDateLong(from)} to ${formatDateLong(through)}`;

function PeriodReports({ sessions, today, weekStart = 'rolling' }: Pick<Props, 'sessions' | 'today' | 'weekStart'>) {
  const [period, setPeriod] = useState<StudyReportPeriod>('weekly');
  const report = useMemo(() => studyReport(sessions, today, period, weekStart), [sessions, today, period, weekStart]);
  const currentLabel = period === 'monthly' ? 'Month to date' : weekStart === 'rolling' ? 'Last 7 days' : 'Week to date';
  const previousLabel = period === 'monthly' ? 'Same dates last month' : weekStart === 'rolling' ? 'Previous 7 days' : 'Same weekdays last week';

  return (
    <div className="study-reports__panel">
      <h3>Weekly and monthly reports</h3>
      <label className="study-reports__field">
        Report period
        <select value={period} onChange={event => setPeriod(event.target.value === 'monthly' ? 'monthly' : 'weekly')}>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </label>
      <dl className="study-reports__summaries">
        {([{ label: currentLabel, data: report.current }, { label: previousLabel, data: report.previous }]).map(({ label, data }) => (
          <div className="study-reports__summary" key={label}>
            <dt>{label}</dt>
            <dd>{dateRange(data.from, data.through)}</dd>
            <dd className="study-reports__value">{timeText(data.minutes)}</dd>
            {data.count > 0 && <dd>{data.count} {data.count === 1 ? 'session' : 'sessions'} across {data.studyDays} {data.studyDays === 1 ? 'day' : 'days'}</dd>}
            {data.confidence !== null && <dd>Average confidence {confidenceText(data.confidence)}</dd>}
          </div>
        ))}
      </dl>
      {report.fullMonth && report.fullMonth.through !== report.previous.through && (
        <p>Full previous month ({dateRange(report.fullMonth.from, report.fullMonth.through)}). {timeText(report.fullMonth.minutes)}.</p>
      )}
      <h4>Study time by subject</h4>
      {report.subjectRows.length === 0 ? <p>No sessions in these periods.</p> : (
        <div className="study-reports__table-scroll" role="region" aria-label="Study time by subject table" tabIndex={0}>
        <table className="study-reports__table" aria-label="Study time by subject">
          <thead><tr><th scope="col">Subject</th><th scope="col">{currentLabel}</th><th scope="col">{previousLabel}</th></tr></thead>
          <tbody>
            {report.subjectRows.map(row => (
              <tr key={row.key}>
                <th scope="row">{row.subject}</th><td>{timeText(row.current)}</td><td>{timeText(row.previous)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}

function ConfidenceTrends({ sessions, today }: Pick<Props, 'sessions' | 'today'>) {
  const [subject, setSubject] = useState('');
  const { subjects, weeks } = useMemo(() => confidenceHistory(sessions, today), [sessions, today]);
  const selected = subjects.some(item => item.key === subject) ? subject : '';

  return (
    <div className="study-reports__panel">
      <h3>Confidence trends</h3>
      <p>Average saved rating per session over six weeks. 1 is low and 5 is high.</p>
      {subjects.length === 0 ? <p>No ratings in the last six weeks.</p> : (
        <>
          <label className="study-reports__field">
            Confidence subject
            <select value={selected} onChange={event => setSubject(event.target.value)}>
              <option value="">All subjects</option>
              {subjects.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </label>
          <dl className="study-reports__confidence">
            {weeks.map(week => {
              const item = week.subjects.get(selected);
              const rating = selected ? (item ? item.confidence / item.count : null) : week.mean;
              return (
                <div key={week.from}>
                  <dt>{dateRange(week.from, week.through)}</dt>
                  <dd>
                    {confidenceText(rating)}
                    {rating !== null && <span className="study-reports__rating" aria-hidden="true"><span style={{ width: `${rating * 20}%` }} /></span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </>
      )}
    </div>
  );
}

function GoalForecast({ sessions, today, goalMinutes }: Props) {
  const [horizon, setHorizon] = useState(3);
  const [plan, setPlan] = useState('');
  const errorId = useId();
  const baseline = useMemo(() => forecastStudyGoal(sessions, today, goalMinutes), [sessions, today, goalMinutes]);
  const estimate = baseline.days[horizon - 1]!;
  const pace = Number(plan);
  const valid = /^\d+$/.test(plan) && pace <= 1440;
  const simulation = valid ? forecastStudyGoal(sessions, today, goalMinutes, pace).days[horizon - 1] : null;

  return (
    <div className="study-reports__panel">
      <h3>Weekly goal forecast</h3>
      <p>The forecast uses your average over the last 7 days, including days with no logs. Older sessions drop out as each new day enters the window.</p>
      <p>{formatDuration(baseline.currentMinutes)} logged toward a {formatDuration(goalMinutes)} goal.
        {baseline.loggedDays >= 2 && ` Average pace ${baseline.pace.toFixed(1)} min per day.`}</p>
      <label className="study-reports__field">
        Forecast date
        <select value={horizon} onChange={event => setHorizon(Number(event.target.value))}>
          {baseline.days.map((day, index) => <option key={index} value={index + 1}>{formatDateLong(day.date)}</option>)}
        </select>
      </label>
      <p aria-live="polite">
        {baseline.loggedDays < 2 ? 'Log sessions on at least two of the last 7 days to see a forecast.'
          : `Estimated ${formatDuration(estimate.minutes)} on ${formatDateLong(estimate.date)} (${estimate.percent} of goal).`}
      </p>
      <h4>Goal simulator</h4>
      <label className="study-reports__field">
        Planned minutes per day
        <input inputMode="numeric" value={plan} onChange={event => setPlan(event.target.value)}
          aria-invalid={plan !== '' && !valid} aria-describedby={errorId} />
      </label>
      <p id={errorId}>Enter whole minutes from 0 to 1,440. Your plan is temporary.</p>
      <p aria-live="polite">
        {simulation && `Estimated ${formatDuration(simulation.minutes)} on ${formatDateLong(simulation.date)} (${simulation.percent} of goal).`}
      </p>
    </div>
  );
}

function StudyHeatmap({ sessions, today }: Pick<Props, 'sessions' | 'today'>) {
  const days = useMemo(() => activityCalendar(sessions, today), [sessions, today]);
  const first = days[0]!.date;
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const columns = Math.ceil((days.length + offset) / 7);
  const bands = ['0 min', '1–29 min', '30–59 min', '60–119 min', '120+ min'];

  return (
    <div className="study-reports__panel">
      <h3>Study activity heatmap</h3>
      <p>{dateRange(first, today)}</p>
      <div className="study-reports__calendar" aria-hidden="true">
        <div className="study-reports__weekdays">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}
        </div>
        <div className="study-reports__heatmap" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {days.map((day, index) => (
            <span className="study-reports__cell" key={day.date} data-level={activityLevel(day.minutes)}
              style={{ gridRow: (index + offset) % 7 + 1, gridColumn: Math.floor((index + offset) / 7) + 1 }}
              title={`${formatDateLong(day.date)} · ${timeText(day.minutes)}`} />
          ))}
        </div>
      </div>
      <ul className="study-reports__legend" aria-label="Minutes logged per day">
        {bands.map((band, index) => <li key={band}><span className="study-reports__cell" data-level={index} aria-hidden="true" />{band}</li>)}
      </ul>
      <details>
        <summary>View daily study times</summary>
        <div className="study-reports__table-scroll" role="region" aria-label="Daily study times table" tabIndex={0}>
        <table className="study-reports__table" aria-label="Daily study times for the last 12 weeks">
          <thead><tr><th scope="col">Date</th><th scope="col">Time logged</th></tr></thead>
          <tbody>
            {days.slice().reverse().map(day => (
              <tr key={day.date}>
                <th scope="row"><time dateTime={day.date}>{formatDateLong(day.date)}</time></th><td>{timeText(day.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </details>
    </div>
  );
}

export function Reports(props: Props) {
  const title = useId();
  return (
    <section className="study-reports" aria-labelledby={title}>
      <h2 id={title}>Study reports</h2>
      {isStudyDate(props.today) ? (
        <>
          <PeriodReports sessions={props.sessions} today={props.today} weekStart={props.weekStart} />
          <ConfidenceTrends sessions={props.sessions} today={props.today} />
          <GoalForecast {...props} />
          <StudyHeatmap sessions={props.sessions} today={props.today} />
        </>
      ) : <p>Reports are unavailable until the local date can be verified.</p>}
    </section>
  );
}
