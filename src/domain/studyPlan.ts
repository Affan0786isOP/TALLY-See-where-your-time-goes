import { addDays, isStudyDate } from './calendar';
import { compareSubjectKeys, normalizeSubject, subjectKey, subjectLabels } from './entry';
import { daysUntil, type Exam } from './exam';
import { whole, type Session } from './session';
import { weekDates } from './week';

type SubjectGoal = { subject: string; minutes: number };
type ExamTarget = { examId: string; minutes: number; from: string };
type TimetableSlot = { subject: string; weekday: number; minutes: number; from: string };
type TimetableOverride = { subject: string; date: string; moveTo: string | null };
type ReviewDate = { subject: string; date: string };

export interface StudyPlan {
  subjectGoals: SubjectGoal[];
  examTargets: ExamTarget[];
  timetable: TimetableSlot[];
  timetableOverrides: TimetableOverride[];
  reviewDates: ReviewDate[];
}

export const EMPTY_STUDY_PLAN: StudyPlan = {
  subjectGoals: [], examTargets: [], timetable: [], timetableOverrides: [], reviewDates: [],
};

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
    && Reflect.ownKeys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function subject(value: unknown): value is string {
  return typeof value === 'string' && normalizeSubject(value) === value && whole([...value].length, 60);
}

export const weekdayOn = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay();
const datedKey = (label: string, date: string | number) => JSON.stringify([subjectKey(label), date]);

function uniqueRows<T>(rows: unknown, valid: (row: unknown) => row is T, keyOf: (row: T) => string): rows is T[] {
  if (!Array.isArray(rows)) return false;
  const keys = new Set<string>();
  for (const row of rows) {
    if (!valid(row)) return false;
    const key = keyOf(row);
    if (keys.has(key)) return false;
    keys.add(key);
  }
  return true;
}

export function isStudyPlan(value: unknown): value is StudyPlan {
  return record(value, ['subjectGoals', 'examTargets', 'timetable', 'timetableOverrides', 'reviewDates'])
    && uniqueRows(value.subjectGoals, (row): row is SubjectGoal => record(row, ['subject', 'minutes'])
      && subject(row.subject) && whole(row.minutes, 10080), row => subjectKey(row.subject))
    && uniqueRows(value.examTargets, (row): row is ExamTarget => record(row, ['examId', 'minutes', 'from'])
      && typeof row.examId === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(row.examId)
      && whole(row.minutes, 525600) && isStudyDate(row.from), row => row.examId)
    && uniqueRows(value.timetable, (row): row is TimetableSlot => record(row, ['subject', 'weekday', 'minutes', 'from'])
      && subject(row.subject) && (row.weekday === 0 || whole(row.weekday, 6))
      && whole(row.minutes, 1440) && isStudyDate(row.from), row => datedKey(row.subject, row.weekday))
    && uniqueRows(value.timetableOverrides, (row): row is TimetableOverride =>
      record(row, ['subject', 'date', 'moveTo']) && subject(row.subject) && isStudyDate(row.date)
      && (row.moveTo === null || (isStudyDate(row.moveTo) && row.moveTo > row.date)), row => datedKey(row.subject, row.date))
    && uniqueRows(value.reviewDates, (row): row is ReviewDate => record(row, ['subject', 'date'])
      && subject(row.subject) && isStudyDate(row.date), row => subjectKey(row.subject));
}

export function subjectGoalProgress(plan: StudyPlan, sessions: readonly Session[], today: string) {
  const dates = new Set(weekDates(today));
  const totals = new Map<string, number>();
  for (const session of sessions) {
    if (!dates.has(session.studyDate)) continue;
    const key = subjectKey(session.subject);
    totals.set(key, (totals.get(key) ?? 0) + session.minutes);
  }
  return plan.subjectGoals.map(goal => ({ ...goal, studied: totals.get(subjectKey(goal.subject)) ?? 0 }));
}

export function examPreparation(exam: Exam, target: ExamTarget, sessions: readonly Session[], today: string) {
  const key = subjectKey(exam.subject);
  const studied = sessions.reduce((total, session) =>
    key && subjectKey(session.subject) === key && session.studyDate >= target.from
      && session.studyDate <= today && session.studyDate < exam.examDate ? total + session.minutes : total, 0);
  const remaining = Math.max(0, target.minutes - studied);
  const nextPreparationDate = today < target.from ? target.from : today;
  const days = Math.max(0, daysUntil(exam.examDate, nextPreparationDate));
  return { studied, remaining, days, perDay: days ? Math.ceil(remaining / days) : null };
}

export function revisionSchedule(plan: StudyPlan, sessions: readonly Session[], today: string) {
  const past = sessions.filter(session => session.studyDate <= today);
  const labels = subjectLabels(past);
  const reviews = new Map<string, Map<string, number>>();
  for (const session of past) {
    const key = subjectKey(session.subject);
    const ratings = reviews.get(key) ?? new Map<string, number>();
    ratings.set(session.studyDate, Math.min(ratings.get(session.studyDate) ?? 5, session.confidence));
    reviews.set(key, ratings);
  }
  const manualDates = new Map(plan.reviewDates.map(row => [subjectKey(row.subject), row.date]));
  return [...reviews].map(([key, ratings]) => {
    const ordered = [...ratings].sort(([a], [b]) => b.localeCompare(a));
    const [latestDate, recentConfidence] = ordered[0]!;
    const priorConfidence = ordered[1]?.[1];
    const interval = recentConfidence <= 2 ? 1 : recentConfidence === 3 ? 3 : (priorConfidence ?? 0) >= 4 ? 7 : 5;
    const manualDate = manualDates.get(key);
    const overridden = manualDate !== undefined && manualDate > latestDate;
    const dueDate = overridden ? manualDate : addDays(latestDate, interval);
    const lowestConfidence = [...ratings.values()].reduce((lowest, rating) => Math.min(lowest, rating), 5);
    return { subject: labels.get(key)!, latestDate, recentConfidence, lowestConfidence, interval, dueDate, overridden };
  }).sort((a, b) => a.dueDate.localeCompare(b.dueDate)
    || a.latestDate.localeCompare(b.latestDate) || compareSubjectKeys(subjectKey(a.subject), subjectKey(b.subject)));
}

export function timetableOccurrences(plan: StudyPlan, sessions: readonly Session[], today: string) {
  const dates = Array.from({ length: 14 }, (_, index) => addDays(today, index - 7));
  const studied = new Map<string, number>();
  for (const session of sessions) {
    if (session.studyDate <= today) {
      const key = datedKey(session.subject, session.studyDate);
      studied.set(key, (studied.get(key) ?? 0) + session.minutes);
    }
  }
  const overrides = new Map(plan.timetableOverrides.map(row => [datedKey(row.subject, row.date), row]));
  const occurrences = [];
  for (const slot of plan.timetable) {
    const movedDates = plan.timetableOverrides
      .filter(row => subjectKey(row.subject) === subjectKey(slot.subject) && row.moveTo && dates.includes(row.moveTo))
      .map(row => row.date);
    const sourceDates = [...new Set([...dates, ...movedDates])];
    for (const originalDate of sourceDates) {
      if (originalDate < slot.from || weekdayOn(originalDate) !== slot.weekday) continue;
      const override = overrides.get(datedKey(slot.subject, originalDate));
      const date = override?.moveTo ?? originalDate;
      if (!dates.includes(date)) continue;
      occurrences.push({ ...slot, date, originalDate, skipped: override?.moveTo === null });
    }
  }
  // Allocate each day's logged minutes once when a make-up overlaps another block.
  return occurrences.sort((a, b) => a.date.localeCompare(b.date) || a.originalDate.localeCompare(b.originalDate))
    .map(item => {
      const key = datedKey(item.subject, item.date);
      const logged = item.skipped ? 0 : Math.min(item.minutes, studied.get(key) ?? 0);
      studied.set(key, (studied.get(key) ?? 0) - logged);
      return { ...item, logged, missed: !item.skipped && item.date < today && logged < item.minutes };
    });
}
