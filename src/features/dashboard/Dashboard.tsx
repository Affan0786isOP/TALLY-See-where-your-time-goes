import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { type Exam, countdownLabel, daysUntil, nextExam } from '../../domain/exam';
import type { DateFormat, DurationFormat, PreferencesData } from '../../domain/preferences';
import { formatDate, formatMinutes } from '../../domain/preferencesFormat';
import { matchingRevisionExam } from '../../domain/revisionExamContext';
import { computeStreak, weekStrip } from '../../domain/streak';
import { analytics } from '../../domain/analytics';
import { compareStudyPeriods, type PeriodComparisonSource } from '../../domain/periodComparison';
import { PeriodComparisonCard } from '../analytics/PeriodComparisonCard';
import { DailyStudyActivity } from './DailyStudyActivity';
import { dueSentence, dueSubjects, goalFeedback } from '../../domain/reminders';
import { formatDateLong } from '../../domain/calendar';
import { formatDuration, goalProgress, weekDates, weekMinutes } from '../../domain/week';
import type { Session } from '../../domain/session';
import { CSV_UNAVAILABLE, SessionCsvExport, type CsvGuard } from '../dataProtection/SessionCsvExport';
import { RescueCopies } from '../dataProtection/RescueCopies';
import { groupByDay } from '../history/group';
import './data-controls.css';

type Props = {
  verifiedExams?: boolean;
  revisionDays?: number | null;
  streak?: { current: number; longest: number } | null;
  sessions: readonly Session[];
  exams?: readonly Exam[];
  goalMinutes: number;
  today: string;
  // Saved sessions could not be loaded: say so instead of showing an empty week.
  unavailable: boolean;
  partialSessionRecovery?: boolean;
  comparison?: PeriodComparisonSource;
  csvReadable?: boolean;
  csvGuard?: CsvGuard;
  paused?: boolean;
  /** Saved display choices; omitted keeps the built-in labels. The week stays the rolling last 7 days. */
  formats?: PreferencesData['formats'];
  onAdd?: () => void;
  onEditGoal: () => void;
  onLogRevision?: (subject: string) => void;
  data: DataProps;
};

// First-open sample and full reset controls (SD2). `sampleBlock` is the reason loading is unavailable.
export type DataProps = {
  separateProfile?: boolean;
  Backup?: ComponentType;
  sampleBlock: string | null;
  sampleFailed: boolean;
  backupPending: boolean;
  backupRetryFailed: boolean;
  onLoadSample: () => void;
  onClear: () => void;
  onRetryBackup: () => void;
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

interface Formatters {
  date: (key: string) => string;
  longDate: (key: string) => string;
  dayLabel: (key: string) => string;
  range: (from: string, to: string) => string;
  minutes: (minutes: number) => string;
  total: (minutes: number) => string;
}

const DEFAULT_FORMATTERS: Formatters = {
  date: shortDate, longDate: formatDateLong, dayLabel, range: rangeText, minutes: formatDuration,
  total: (minutes) => (minutes === 0 ? '0 h' : formatDuration(minutes)),
};

// 'long' dates and 'compact' durations are the built-in labels, so default preferences render exactly as before.
function makeFormatters(date: DateFormat | undefined, duration: DurationFormat | undefined): Formatters {
  const customDate = date && date !== 'long' ? date : undefined;
  const customDuration = duration && duration !== 'compact' ? duration : undefined;
  if (!customDate && !customDuration) return DEFAULT_FORMATTERS;
  const dateText = customDate ? (key: string) => formatDate(key, customDate, 'en') : DEFAULT_FORMATTERS.date;
  const minutes = customDuration ? (m: number) => formatMinutes(m, customDuration, 'en') : DEFAULT_FORMATTERS.minutes;
  return {
    date: dateText,
    longDate: dateText,
    dayLabel: customDate ? (key) => `${parts(key).weekday} ${dateText(key)}` : dayLabel,
    range: customDate ? (from, to) => `${dateText(from)}–${dateText(to)}` : rangeText,
    minutes,
    total: customDuration ? minutes : DEFAULT_FORMATTERS.total,
  };
}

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

// Polite, once per change, prefixed so it never duplicates the visible sentence verbatim; the first render and an unavailable period say nothing. Not role="status": the app's save notice owns that.
function useFeedbackAnnouncement(ready: boolean, paused: boolean, goalText: string, dueKeys: string, dueSummary: string) {
  const [message, setMessage] = useState<{ key: string; text: string }>();
  const previous = useRef<{ goalText: string; dueKeys: string } | undefined>(undefined);
  useEffect(() => {
    // Compare against the last accessible state once main is no longer inert.
    if (ready && paused) return;
    const before = previous.current;
    previous.current = ready ? { goalText, dueKeys } : undefined;
    if (!ready || !before) return;
    const changed = [before.goalText !== goalText && goalText, before.dueKeys !== dueKeys && dueSummary].filter(Boolean);
    // A shorter gap can change while the count and longest gap stay the same.
    if (changed.length) setMessage({ key: dueKeys, text: `Updated: ${changed.join(' ')}` });
  }, [ready, paused, goalText, dueKeys, dueSummary]);
  return message && <span key={message.key}>{message.text}</span>;
}

function DataControls({
  separateProfile = false, Backup,
  sampleBlock, sampleFailed, backupPending, backupRetryFailed, onLoadSample, onClear, onRetryBackup, exportSessions, csvGuard, showRescue = false,
}: DataProps & { exportSessions: readonly Session[] | null; csvGuard?: CsvGuard; showRescue?: boolean }) {
  const [Chooser, setChooser] = useState<ComponentType<{ selected: boolean }>>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const rows = useMemo(
    () => exportSessions && groupByDay(exportSessions).flatMap((day) => day.sessions),
    [exportSessions],
  );

  return (
    <section className="data-controls" aria-labelledby="data-title">
      <details open={separateProfile || showRescue || backupPending || sampleFailed}>
        <summary><h2 id="data-title" tabIndex={-1}>Manage data</h2></summary>
        {Backup && <Backup />}
        {!separateProfile && (showRescue || backupPending) && <RescueCopies />}
        {backupPending && (
          <div className="backup-pending">
            <p>A recovery backup remains in this browser. Removing it permanently deletes that copy.</p>
            {backupRetryFailed && <p role="alert" className="form-error">The backup could not be removed. Try again.</p>}
            <button type="button" className="text-button" onClick={onRetryBackup}>Retry removing backup</button>
          </div>
        )}
        {rows === null
          ? <p>{CSV_UNAVAILABLE}</p>
          : rows.length > 0 && <SessionCsvExport rows={rows} filtered={false} guard={csvGuard} />}
        <p id="sample-description">Load three fictional sessions for Maths, English and Science. Their dates are set when you load them.</p>
        {sampleBlock && <p id="sample-note" className="muted">{sampleBlock}</p>}
        {sampleFailed && <p role="alert" className="form-error">{separateProfile
          ? 'The sample could not be verified. Reload and check History before trying again.'
          : 'The sample could not be saved. Nothing was added.'}</p>}
        <div className="data-actions">
          <button type="button" className="primary-button" disabled={sampleBlock !== null} aria-describedby={sampleBlock ? 'sample-note' : undefined} onClick={onLoadSample}>
            Load sample data
          </button>
        </div>
        <div className="data-controls-clear">
          <button type="button" className="text-button" onClick={onClear}>Clear all data</button>
        </div>
      </details>
      <button type="button" className="text-button" aria-expanded={profilesOpen} aria-controls="local-profiles" onClick={() => {
        setProfilesOpen(!profilesOpen);
        if (!profilesOpen && !Chooser) {
          setLoadFailed(false);
          void import('../dataProtection/ProfileChooser')
            .then(module => setChooser(() => module.ProfileChooser)).catch(() => setLoadFailed(true));
        }
      }}>{separateProfile ? 'Local profiles · Separate copy' : 'Local profiles'}</button>
      <div id="local-profiles" hidden={!profilesOpen}>
        {Chooser ? <Chooser selected={separateProfile} /> :
          <p>{loadFailed ? 'Profile controls unavailable. Reconnect and try again.' : 'Loading profile controls…'}</p>}
      </div>
    </section>
  );
}

export function Dashboard({ verifiedExams, revisionDays, streak: override, sessions, exams = [], goalMinutes, today, unavailable, partialSessionRecovery = false, comparison, csvReadable = !unavailable, csvGuard, paused = false, formats, onAdd, onEditGoal, onLogRevision, data }: Props) {
  const fmt = useMemo(() => makeFormatters(formats?.date, formats?.duration), [formats?.date, formats?.duration]);
  const studied = weekMinutes(sessions, today);
  const feedback = goalFeedback(studied, goalMinutes, formats && formats.duration !== 'compact' ? fmt.minutes : undefined);
  const due = revisionDays === null ? [] : dueSubjects(sessions, today, revisionDays);
  const dueSummary = revisionDays === null ? '' : due.length === 0 ? 'No revision due' : `${due.length} subject${due.length === 1 ? '' : 's'} due for revision, longest gap ${due[0]!.days} days`;
  const dueKeys = JSON.stringify(due.map(item => [item.key, item.days]));
  const announcement = useFeedbackAnnouncement(!unavailable, paused, feedback.text, dueKeys, dueSummary);

  if (unavailable) {
    return (
      <>
        <section className="history-empty">
          <h2>Saved sessions could not be shown</h2>
          <p>Your saved sessions could not be loaded, so no progress is shown here. See the notice above.</p>
        </section>
        {comparison && <PeriodComparisonCard formats={formats} comparison={compareStudyPeriods({ kind: 'unavailable' }, today)} />}
        <DataControls {...data} exportSessions={null} showRescue />
      </>
    );
  }

  const dates = weekDates(today);
  const progress = goalProgress(studied, goalMinutes);
  const { rows, lowest } = analytics(sessions, today);
  const futureOnly = sessions.length > 0 && lowest.length === 0;
  const periods = comparison && compareStudyPeriods(comparison, today);
  const hasActivity = periods?.kind === 'ready' && (periods.current.sessionCount + periods.previous.sessionCount > 0);
  const fresh = sessions.length === 0 && !partialSessionRecovery && csvReadable && !data.backupPending && comparison?.kind !== 'unavailable';
  const widest = Math.max(0, ...rows.map((row) => row.minutes));
  const streak = override === undefined ? computeStreak(sessions, today) : override;
  const confirmedSessions = comparison?.kind === 'confirmed-sessions' && comparison.sessions === sessions && !partialSessionRecovery;
  const matching = verifiedExams && confirmedSessions && due[0]
    ? matchingRevisionExam(due[0], exams, today) : null;
  const upcoming = nextExam(exams, today);
  const plural = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

  return (
    <div className="dashboard">
      <div className="sr-only" data-testid="dashboard-feedback-announcement" aria-live="polite" aria-atomic="true">{announcement}</div>
      {fresh && (
        <section className="first-study" aria-labelledby="start-title">
          <svg viewBox="0 0 116 88" width="116" height="88" fill="none" aria-hidden="true">
            <circle cx="58" cy="44" r="41" fill="#B6B5FF" opacity=".26" />
            <g stroke="#191931" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path fill="#B6B5FF" d="M9 24h98v50H9z"/>
              <path fill="#F4F3FF" d="M58 71Q40 61 14 67V17Q41 11 58 22Q75 11 102 17V67Q76 61 58 71ZM58 22v49"/>
              <path d="M24 31q12-2 23 2M24 41q12-2 23 2M24 51q9-2 15 1" stroke="#8385A6"/>
              <path d="m70 42 7 7 15-19" stroke="#5551B5" strokeWidth="5"/>
              <path fill="#FFACC1" d="M86 15v24l6-5 6 5V15Z" transform="translate(-21 3) scale(1 .85)"/>
            </g>
            <path fill="currentColor" d="m13 1 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm91 6 1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
          </svg>
          <h2 id="start-title">Let’s get studying.</h2>
          <p>Log your first session to see your progress.</p>
          {onAdd && <button type="button" className="primary-button" onClick={onAdd}>Add your first session</button>}
          {data.sampleBlock === null && <button type="button" className="text-button" onClick={data.onLoadSample}
            aria-describedby="sample-description">Try sample data</button>}
        </section>
      )}
      <section className="goal-card" aria-labelledby="week-title">
        <svg className="week-art" viewBox="0 0 220 138" fill="none" aria-hidden="true">
          <circle cx="128" cy="68" r="61" fill="#51527B" />
          <g stroke="#191931" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
            <path fill="#B6B5FF" d="M26 100h147v25H26a12.5 12.5 0 0 1 0-25Z" />
            <path fill="#F4F3FF" d="M173 105H28a7.5 7.5 0 0 0 0 15h145" />
            <path fill="#FFACC1" d="M45 74h136a13 13 0 0 1 0 26H45Z" />
            <path fill="#F4F3FF" d="M45 79h133a8 8 0 0 1 0 16H45" />
            <path fill="#993851" d="M148 85h13v25l-6-6-7 6Z" />
            <g transform="rotate(-9 30 62)">
              <path fill="#E0E2F3" d="M40 44h100v30H40a15 15 0 0 1 0-30Z" />
              <path fill="#F4F3FF" d="M140 50H42a9 9 0 0 0 0 18h98" />
              <path d="M48 59h80" stroke="#8385A6" strokeWidth="2" />
            </g>
            <path fill="#FFACC1" d="m153 66 33-54q4-6 10-2l3 2q5 3 2 9l-34 54-18 11Z" />
            <path fill="#F4F3FF" d="m153 66 14 9-18 11Z" />
            <path d="m183 18 15 9m-18-4 15 9m-41 45 4 3" />
          </g>
          <path fill="#F4F3FF" d="m49 9 3 10 10 3-10 3-3 10-3-10-10-3 10-3zm151 41 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM87 1l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        </svg>
        <div className="section-head">
          <div>
            <h2 id="week-title" tabIndex={-1}>Your week</h2>
            <p className="muted">{fmt.range(dates[0]!, today)} · Last 7 days</p>
          </div>
          <button type="button" className="text-button" onClick={onEditGoal}>Edit goal</button>
        </div>
        <p className="goal-total">
          <span className="metric">{fmt.total(studied)}</span> <span className="muted">of {fmt.total(goalMinutes)}</span>
          <span className="metric percent">{progress.percent}</span>
        </p>
        <div
          className={progress.reached ? 'progress reached' : 'progress'} role="progressbar" aria-label="Weekly goal progress"
          aria-valuemin={0} aria-valuemax={goalMinutes} aria-valuenow={Math.min(studied, goalMinutes)}
          aria-valuetext={`${progress.percent} · ${fmt.minutes(studied)} of ${fmt.minutes(goalMinutes)}`}
        >
          <div className="progress-fill" style={{ width: `${progress.fill}%` }} />
        </div>
        {sessions.length > 0 && !studied && <p className="goal-status">
          {futureOnly ? 'Future sessions appear in History and do not count toward this week.'
            : 'No sessions in the last 7 days. Earlier sessions remain in History.'}
        </p>}
        {sessions.length > 0 && !studied && onAdd && <button type="button" className="text-button" onClick={onAdd}>Start this week’s first session</button>}
        {studied > 0 && <p className={feedback.reached ? 'goal-status reached' : 'goal-status'}>{feedback.reached && <Check />}{feedback.reached ? feedback.text : fmt.total(goalMinutes - studied) + ' remaining'}</p>}
      </section>

      {lowest[0] && <div className={due[0] && due[0].subject === lowest[0]?.subject ? 'revision paired' : 'revision'}>
        <section aria-labelledby="weakest-title">
          <h2 id="weakest-title">Weakest subject</h2>
          <p className="weakest">
            <strong className="subject">{lowest[0].subject}</strong>
            <span className="muted">Lowest confidence · {partialSessionRecovery ? 'Recovered sessions' : 'All time'}</span>
            <span>{lowest[0].rating}/5 on {fmt.date(lowest[0].date)}</span>
          </p>
          {lowest.length > 1 && (
            <details className="confidence-ties">
              <summary>Others with the same low score ({lowest.length - 1})</summary>
              <ul>
                {lowest.slice(1).map(item => (
                  <li key={item.subject}>{item.subject} · {item.rating}/5 on {fmt.date(item.date)}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
        {due[0] && <section aria-labelledby="revise-title">
          <h2 id="revise-title" tabIndex={-1}>Time to revise</h2>
              <p className="focus">{dueSentence(due[0]!)}</p>
              <p className="muted">Longest gap first. Last logged on <time dateTime={due[0]!.date}>{fmt.longDate(due[0]!.date)}</time>.</p>
              {matching && <p id="revision-exam">Matching exam: {matching.name} on <time dateTime={matching.examDate}>{fmt.longDate(matching.examDate)}</time>.
                {' '}This is the next exam for {due[0]!.subject}. Exam dates do not change the order or indicate readiness.</p>}
              {onLogRevision && (
                <button key={due[0]!.key} id="log-revision" data-revision-subject={due[0]!.subject}
                  aria-describedby={matching ? 'revision-exam' : undefined}
                  type="button" className="text-button revision-action"
                  onClick={() => onLogRevision(due[0]!.subject)}>
                  Log study for {due[0]!.subject}
                </button>
              )}
              {due.length > 1 && (
                <ul className="due-list">
                  {due.slice(1).map(item => <li key={item.key}>{dueSentence(item)}</li>)}
                </ul>
              )}
        </section>}
      </div>}

      {upcoming && (
        <section className="next-exam" aria-labelledby="next-exam-title">
          <div className="section-head">
            <h2 id="next-exam-title">Next exam</h2>
            <a className="text-button" href="#/study-tools">Manage exams</a>
          </div>
          <p className="next-exam-count">{countdownLabel(daysUntil(upcoming.examDate, today))}</p>
          <p className="next-exam-name"><strong>{upcoming.name}</strong></p>
          <p className="muted">{[upcoming.subject, fmt.longDate(upcoming.examDate)].filter(Boolean).join(' · ')}</p>
        </section>
      )}

      {streak && streak.longest > 0 && (
        <section className="streak" aria-labelledby="streak-title">
          <h2 id="streak-title">Study streak</h2>
          <p className="streak-count"><span className="metric">{plural(streak.current)}</span></p>
          <p className="muted">Longest: {plural(streak.longest)}</p>
          <ol className="streak-days">
            {weekStrip(sessions, today).map(({ date, studied }) => (
              <li key={date} className={studied ? 'studied' : undefined}>
                <span className="streak-dot" aria-hidden="true" />
                <time className="streak-day" dateTime={date}>
                  {fmt.dayLabel(date).split(' ').map(part => <span key={part}>{part} </span>)}
                </time>
                <span className="sr-only"> {studied ? 'Studied' : 'No study'}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {rows.length > 0 && (
        <section aria-labelledby="subjects-title">
          <h2 id="subjects-title" className="section-head">
            By subject <span className="muted">Last 7 days</span>
          </h2>
          {rows.map(row => <SubjectRow key={row.subject} row={row} dates={dates} widest={widest} fmt={fmt} />)}
        </section>
      )}

      {periods && (periods.kind !== 'ready' || periods.change) && <PeriodComparisonCard formats={formats} comparison={periods} />}
      {comparison && (hasActivity || comparison.kind === 'unavailable') && <DailyStudyActivity formats={formats} source={comparison} today={today} />}
      <DataControls {...data} exportSessions={csvReadable ? sessions : null} csvGuard={csvGuard} showRescue={partialSessionRecovery || !csvReadable || comparison?.kind === 'unavailable'} />
    </div>
  );
}

function SubjectRow({ row, dates, widest, fmt }: {
  row: ReturnType<typeof analytics>['rows'][number];
  dates: string[];
  widest: number;
  fmt: Formatters;
}) {
  const [expanded, setExpanded] = useState(false);
  const dayMax = expanded ? Math.max(...row.daily) : 0;
  return (
    <details className="subject-row" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>
        <span className="subject">{row.subject}</span>
        <span className="duration">{fmt.minutes(row.minutes)}</span>
        <Bar value={row.minutes} max={widest} />
      </summary>
      {expanded && (
        <ul className="daily">
          {dates.map((date, i) => (
            <li key={date}>
              <span>{fmt.dayLabel(date)}</span>
              <span>{fmt.minutes(row.daily[i]!)}</span>
              <Bar value={row.daily[i]!} max={dayMax} />
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
