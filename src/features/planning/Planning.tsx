import { useId, useRef, useState, type FormEvent } from 'react';
import { hrefFor } from '../../app/route';
import { addDays, formatDateLong } from '../../domain/calendar';
import { normalizeSubject, subjectKey, subjectSuggestions } from '../../domain/entry';
import { countdownLabel, daysUntil, sortExams, type Exam } from '../../domain/exam';
import type { Session } from '../../domain/session';
import {
  EMPTY_STUDY_PLAN, examPreparation, isStudyPlan, revisionSchedule, subjectGoalProgress,
  timetableOccurrences, type StudyPlan,
} from '../../domain/studyPlan';
import { formatDuration } from '../../domain/week';
import './planning.css';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const field = (data: FormData, name: string) => String(data.get(name) ?? '');
const sameSubject = (a: string, b: string) => subjectKey(a) === subjectKey(b);
const dateLabel = (date: string) => <time dateTime={date}>{formatDateLong(date)}</time>;

function replaceRow<T>(rows: T[], matches: (row: T) => boolean, replacement?: T): T[] {
  const current = rows.findIndex(matches);
  if (replacement === undefined) return rows.filter(row => !matches(row));
  return current === -1 ? [...rows, replacement] : rows.map((row, index) => index === current ? replacement : row);
}

export function Planning({ sessions, exams, today, plan = EMPTY_STUDY_PLAN, save, onLogRevision }: {
  sessions: readonly Session[];
  exams: readonly Exam[];
  today: string;
  plan?: StudyPlan;
  save: (value: StudyPlan) => Promise<boolean>;
  onLogRevision?: (subject: string) => void;
}) {
  const id = useId();
  const subjectList = `${id}-subjects`;
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ text: string; failed: boolean }>({ text: '', failed: false });
  const goals = subjectGoalProgress(plan, sessions, today);
  const upcoming = sortExams(exams, today).filter(exam => exam.examDate >= today);
  const reviews = revisionSchedule(plan, sessions, today);
  const occurrences = timetableOccurrences(plan, sessions, today);
  const nextBlocks = occurrences.filter(item => item.date >= today || item.missed);

  async function persist(next: StudyPlan, form?: HTMLFormElement) {
    if (pending.current) return;
    if (!isStudyPlan(next)) {
      setStatus({ text: 'Check the subject, minutes and date, then try again.', failed: true });
      return;
    }
    pending.current = true;
    setSaving(true);
    setStatus({ text: 'Saving study plan…', failed: false });
    try {
      if (!await save(next)) {
        setStatus({ text: 'The study plan could not be saved. Try again.', failed: true });
        return;
      }
      form?.reset();
      setStatus({ text: 'Study plan saved.', failed: false });
    } catch {
      setStatus({ text: 'The study plan could not be saved. Try again.', failed: true });
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, change: (data: FormData) => StudyPlan, reset = false) {
    event.preventDefault();
    const form = event.currentTarget;
    void persist(change(new FormData(form)), reset ? form : undefined);
  }

  return (
    <div className="study-plan">
      <datalist id={subjectList}>
        {subjectSuggestions(sessions, today).map(subject => <option key={subject} value={subject} />)}
      </datalist>
      <div className="study-plan-feedback">
        <p role="status">{status.failed ? '' : status.text}</p>
        <p role="alert" className="form-error">{status.failed ? status.text : ''}</p>
      </div>
      <fieldset className="study-plan-sections" disabled={saving}>
        <legend className="sr-only">Study plan controls</legend>
        <section className="study-plan-section study-plan-revision" aria-labelledby={`${id}-review`}>
          <h2 id={`${id}-review`}>Revision priorities</h2>
          <p>Subjects appear in review date order. The lowest rating on each study day sets the interval: 1?2 suggests one day, 3 suggests three days, and 4?5 suggests five days. Two recent study days rated at least 4 suggest seven days.</p>
          <p>These dates are suggestions. You can set a different date or return to the suggestion; changing a date does not log a session.</p>
          {reviews.length === 0 && <p>Log a study session to see its first review date.</p>}
          <ul className="study-plan-list">
            {reviews.map(review => {
              const due = review.dueDate <= today;
              const overdue = daysUntil(today, review.dueDate);
              return (
                <li key={subjectKey(review.subject)} className="study-plan-row">
                  <h3>{review.subject}</h3>
                  <p className={due ? 'study-plan-due' : undefined}>
                    {overdue > 0 ? `${overdue} ${overdue === 1 ? 'day' : 'days'} overdue` : due ? 'Due today' : <>Due {dateLabel(review.dueDate)}</>}
                  </p>
                  <p>Last studied {dateLabel(review.latestDate)} · latest day confidence {review.recentConfidence}/5 · historical low {review.lowestConfidence}/5.</p>
                  <p>{review.overridden ? <>You set this review for {dateLabel(review.dueDate)}. The suggested date is {dateLabel(addDays(review.latestDate, review.interval))} ({review.interval} {review.interval === 1 ? 'day' : 'days'} after the last study day).</> :
                    <>Suggested interval of {review.interval} {review.interval === 1 ? 'day' : 'days'}.
                      {review.interval === 7 && ' Confidence was at least 4/5 on both of the latest study days.'}</>}</p>
                  <div className="study-plan-actions">
                    {due && onLogRevision && <button type="button" className="text-button" onClick={() => onLogRevision(review.subject)}>Log revision for {review.subject}</button>}
                    <details>
                      <summary>Change review date<span className="sr-only"> for {review.subject}</span></summary>
                      <form className="study-plan-form" onSubmit={event => submit(event, data => ({
                        ...plan, reviewDates: replaceRow(plan.reviewDates, row => sameSubject(row.subject, review.subject),
                          { subject: review.subject, date: field(data, 'date') }),
                      }))}>
                        <label className="field">Review date<input name="date" type="date" required min={today > review.latestDate ? today : addDays(today, 1)} defaultValue={review.overridden && review.dueDate >= (today > review.latestDate ? today : addDays(today, 1)) ? review.dueDate : undefined} /></label>
                        <button className="primary-button">Set date</button>
                        {review.overridden && <button type="button" className="text-button" onClick={() => void persist({
                          ...plan, reviewDates: replaceRow(plan.reviewDates, row => sameSubject(row.subject, review.subject)),
                        })}>Use suggested date</button>}
                      </form>
                    </details>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="study-plan-section" aria-labelledby={`${id}-goals`}>
          <h2 id={`${id}-goals`}>Subject goals</h2>
          <p>Progress uses logged study time from today and the previous six days.</p>
          <ul className="study-plan-list">
            {goals.map(goal => (
              <li key={subjectKey(goal.subject)} className="study-plan-row">
                <h3>{goal.subject}</h3>
                <progress aria-label={`${goal.subject} goal progress`} max={goal.minutes} value={Math.min(goal.studied, goal.minutes)} />
                <p>{formatDuration(goal.studied)} of {formatDuration(goal.minutes)} · {goal.studied >= goal.minutes
                  ? 'Goal reached' : `${formatDuration(goal.minutes - goal.studied)} remaining`}</p>
                <button type="button" className="text-button destructive" onClick={() => void persist({
                  ...plan, subjectGoals: replaceRow(plan.subjectGoals, row => sameSubject(row.subject, goal.subject)),
                })}>Remove {goal.subject} goal</button>
              </li>
            ))}
          </ul>
          <form className="study-plan-form" onSubmit={event => submit(event, data => {
            const subject = normalizeSubject(field(data, 'subject'));
            const minutes = Number(field(data, 'minutes'));
            return { ...plan, subjectGoals: replaceRow(plan.subjectGoals, row => sameSubject(row.subject, subject), { subject, minutes }) };
          }, true)}>
            <label className="field">Goal subject<input name="subject" list={subjectList} required /></label>
            <label className="field">Weekly minutes<input name="minutes" type="number" inputMode="numeric" min={1} max={10080} required /></label>
            <button className="primary-button">Set subject goal</button>
          </form>
        </section>
        <section className="study-plan-section" aria-labelledby={`${id}-exams`}>
          <h2 id={`${id}-exams`}>Upcoming exams</h2>
          <p>Set a preparation target to divide remaining minutes among the days before the exam.</p>
          {upcoming.length === 0 ? <p>No upcoming exams. Add one in <a href={hrefFor('study-tools')}>Study Tools</a>.</p> :
            <ul className="study-plan-list">
              {upcoming.map(exam => {
                const target = plan.examTargets.find(row => row.examId === exam.id);
                const preparation = target && examPreparation(exam, target, sessions, today);
                return (
                  <li key={exam.id} className="study-plan-row">
                    <h3>{exam.name}</h3>
                    <p>{exam.subject && <>{exam.subject} · </>}{dateLabel(exam.examDate)} · {countdownLabel(daysUntil(exam.examDate, today))}</p>
                    {!exam.subject ? <p>Assign a subject in <a href={hrefFor('study-tools')}>Study Tools</a> to track preparation.</p> : (
                      <>
                        {preparation && target && <>
                          <p>{formatDuration(preparation.studied)} logged for this subject since {dateLabel(target.from)}. {formatDuration(preparation.remaining)} remaining.</p>
                          {preparation.remaining > 0 && <p>{preparation.perDay === null ? 'There are no preparation days left.' :
                            preparation.perDay > 1440 ? 'This target needs more than 24 hours per day. Choose a smaller target.' :
                            <>Suggested pace of {formatDuration(preparation.perDay)} per day over {preparation.days} {preparation.days === 1 ? 'day' : 'days'}.</>}</p>}
                        </>}
                        <form className="study-plan-form" key={target?.minutes} onSubmit={event => submit(event, data => ({
                          ...plan, examTargets: replaceRow(plan.examTargets, row => row.examId === exam.id, {
                            examId: exam.id, from: target?.from ?? today, minutes: Number(field(data, 'minutes')),
                          }),
                        }))}>
                          <label className="field">Preparation minutes<span className="sr-only"> for {exam.name}</span>
                            <input name="minutes" type="number" inputMode="numeric" min={1} max={525600} defaultValue={target?.minutes} required />
                          </label>
                          <button className="primary-button">Set preparation target</button>
                          {target && <button type="button" className="text-button destructive" onClick={() => void persist({
                            ...plan, examTargets: replaceRow(plan.examTargets, row => row.examId === exam.id),
                          })}>Remove target</button>}
                        </form>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>}
        </section>
        <section className="study-plan-section" aria-labelledby={`${id}-timetable`}>
          <h2 id={`${id}-timetable`}>Weekly timetable</h2>
          <p>Add one recurring block per subject and weekday. Upcoming blocks and the past week’s missed blocks appear below.</p>
          <form className="study-plan-form" onSubmit={event => submit(event, data => {
            const subject = normalizeSubject(field(data, 'subject'));
            const weekday = Number(field(data, 'weekday'));
            const matches = (row: StudyPlan['timetable'][number]) => row.weekday === weekday && sameSubject(row.subject, subject);
            const from = plan.timetable.find(matches)?.from ?? today;
            return { ...plan, timetable: replaceRow(plan.timetable, matches, {
              subject, weekday, minutes: Number(field(data, 'minutes')), from,
            }) };
          }, true)}>
            <label className="field">Timetable subject<input name="subject" list={subjectList} required /></label>
            <label className="field">Weekday<select name="weekday" defaultValue="1">
              {WEEKDAYS.map((day, weekday) => <option key={day} value={weekday}>{day}</option>)}
            </select></label>
            <label className="field">Block minutes<input name="minutes" type="number" inputMode="numeric" min={1} max={1440} required /></label>
            <button className="primary-button">Set weekly block</button>
          </form>
          {plan.timetable.length > 0 && <details>
            <summary>Manage weekly blocks</summary>
            <ul className="study-plan-list">
              {plan.timetable.map(item => (
                <li key={JSON.stringify([subjectKey(item.subject), item.weekday])}>
                  <p>{WEEKDAYS[item.weekday]} · {item.subject} · {formatDuration(item.minutes)}</p>
                  <button type="button" className="text-button destructive" onClick={() => void persist({
                    ...plan,
                    timetable: replaceRow(plan.timetable, row => row.weekday === item.weekday && sameSubject(row.subject, item.subject)),
                    timetableOverrides: plan.timetableOverrides.filter(row =>
                      !sameSubject(row.subject, item.subject) || new Date(`${row.date}T00:00:00Z`).getUTCDay() !== item.weekday),
                  })}>Remove {WEEKDAYS[item.weekday]} {item.subject} block</button>
                </li>
              ))}
            </ul>
          </details>}
          <ul className="study-plan-list">
            {nextBlocks.map(item => {
              const matches = (row: StudyPlan['timetableOverrides'][number]) =>
                row.date === item.originalDate && sameSubject(row.subject, item.subject);
              const override = plan.timetableOverrides.find(matches);
              const tomorrow = addDays(item.originalDate, 1);
              return (
                <li key={JSON.stringify([subjectKey(item.subject), item.originalDate])} className="study-plan-row">
                  <h3>{item.subject} · {dateLabel(item.date)}</h3>
                  <p>{item.skipped ? 'Skipped' : item.missed ? 'Missed target' : item.logged === item.minutes ? 'Completed' : 'Scheduled'} · {formatDuration(item.logged)} logged of {formatDuration(item.minutes)} planned</p>
                  {item.date !== item.originalDate && <p>Moved from {dateLabel(item.originalDate)}</p>}
                  <details>
                    <summary>Change this block<span className="sr-only"> for {item.subject} on {formatDateLong(item.date)}</span></summary>
                    <form className="study-plan-form" onSubmit={event => submit(event, data => ({
                      ...plan, timetableOverrides: replaceRow(plan.timetableOverrides, matches,
                        { subject: item.subject, date: item.originalDate, moveTo: field(data, 'date') }),
                    }))}>
                      <label className="field">Move to date<input name="date" type="date" min={today > tomorrow ? today : tomorrow} required /></label>
                      <button className="primary-button">Move full block</button>
                      {!item.skipped && <button type="button" className="text-button" onClick={() => void persist({
                        ...plan, timetableOverrides: replaceRow(plan.timetableOverrides, matches,
                          { subject: item.subject, date: item.originalDate, moveTo: null }),
                      })}>Skip this block</button>}
                      {override && <button type="button" className="text-button" onClick={() => void persist({
                        ...plan, timetableOverrides: replaceRow(plan.timetableOverrides, matches),
                      })}>Restore original block</button>}
                    </form>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      </fieldset>
    </div>
  );
}
