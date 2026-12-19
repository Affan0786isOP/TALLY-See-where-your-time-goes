import { addDays } from './calendar';
import type { WeekStart } from './preferences';
import { weekDatesFor } from './preferencesFormat';
import { compareSubjectKeys, subjectKey, subjectLabels } from './entry';
import { whole, type Session } from './session';
import { goalProgress, weekDates, weekMinutes } from './week';

type Range = { from: string; through: string };
export type StudyReportPeriod = 'weekly' | 'monthly';

const monthStart = (date: string) => `${date.slice(0, 7)}-01`;
const average = (sum: number, count: number) => count ? sum / count : null;
const lastWeek = (through: string): Range => ({ from: weekDates(through)[0]!, through });

function reportRanges(today: string, period: StudyReportPeriod, weekStart: WeekStart) {
  if (period === 'weekly' && weekStart !== 'rolling') {
    const from = weekDatesFor(today, weekStart)[0]!;
    return {
      current: { from, through: today },
      previous: { from: addDays(from, -7), through: addDays(today, -7) },
    };
  }
  if (period === 'weekly') return { current: lastWeek(today), previous: lastWeek(addDays(today, -7)) };
  const from = monthStart(today);
  const previousEnd = addDays(from, -1);
  const previousFrom = monthStart(previousEnd);
  const matchedEnd = addDays(previousFrom, Number(today.slice(-2)) - 1);
  return {
    current: { from, through: today },
    previous: { from: previousFrom, through: matchedEnd < previousEnd ? matchedEnd : previousEnd },
    fullMonth: { from: previousFrom, through: previousEnd },
  };
}

function summarize(sessions: readonly Session[], range: Range) {
  let minutes = 0;
  let count = 0;
  let confidence = 0;
  const dates = new Set<string>();
  const subjects = new Map<string, { minutes: number; count: number; confidence: number }>();
  for (const session of sessions) {
    if (session.studyDate < range.from || session.studyDate > range.through) continue;
    const key = subjectKey(session.subject);
    let subject = subjects.get(key);
    if (!subject) {
      subject = { minutes: 0, count: 0, confidence: 0 };
      subjects.set(key, subject);
    }
    subject.minutes += session.minutes;
    subject.confidence += session.confidence;
    subject.count++;
    minutes += session.minutes;
    confidence += session.confidence;
    count++;
    dates.add(session.studyDate);
  }
  return { ...range, minutes, count, studyDays: dates.size, confidence: average(confidence, count), subjects };
}

export function studyReport(sessions: readonly Session[], today: string, period: StudyReportPeriod, weekStart: WeekStart = 'rolling') {
  const ranges = reportRanges(today, period, weekStart);
  const eligible = sessions.filter(session => session.studyDate >= ranges.previous.from && session.studyDate <= today);
  const labels = subjectLabels(eligible.filter(session => session.studyDate <= ranges.previous.through || session.studyDate >= ranges.current.from));
  const current = summarize(eligible, ranges.current);
  const previous = summarize(eligible, ranges.previous);
  const subjectRows = [...labels.keys()].map(key => ({
    key,
    subject: labels.get(key)!,
    current: current.subjects.get(key)?.minutes ?? null,
    previous: previous.subjects.get(key)?.minutes ?? null,
  })).sort((a, b) => (b.current ?? 0) - (a.current ?? 0)
    || (b.previous ?? 0) - (a.previous ?? 0) || compareSubjectKeys(a.key, b.key));
  const fullMonth = ranges.fullMonth ? summarize(eligible, ranges.fullMonth) : null;
  return { current, previous, fullMonth, subjectRows };
}

export function confidenceHistory(sessions: readonly Session[], today: string) {
  const count = 6;
  const earliest = addDays(today, 1 - count * 7);
  const eligible = sessions.filter(session => session.studyDate >= earliest && session.studyDate <= today);
  const labels = subjectLabels(eligible);
  const subjects = [...labels.keys()].sort(compareSubjectKeys).map(key => ({ key, label: labels.get(key)! }));
  const weeks = Array.from({ length: count }, (_, index) => {
    const summary = summarize(eligible, lastWeek(addDays(today, (index - count + 1) * 7)));
    return {
      from: summary.from,
      through: summary.through,
      mean: summary.confidence,
      count: summary.count,
      subjects: summary.subjects,
    };
  });
  return { weeks, subjects };
}

export function activityCalendar(sessions: readonly Session[], today: string) {
  const days = Array.from({ length: 84 }, (_, index) => ({ date: addDays(today, index - 83), minutes: 0 }));
  const byDate = new Map(days.map(day => [day.date, day]));
  for (const session of sessions) {
    const day = byDate.get(session.studyDate);
    if (day) day.minutes += session.minutes;
  }
  return days;
}

export function forecastStudyGoal(sessions: readonly Session[], today: string, goal: number, plannedMinutes?: number) {
  const { from } = lastWeek(today);
  const eligible = sessions.filter(session => session.studyDate >= from && session.studyDate <= today);
  const currentMinutes = weekMinutes(eligible, today);
  const loggedDays = new Set(eligible.map(session => session.studyDate)).size;
  const plan = plannedMinutes === 0 || whole(plannedMinutes, 1440) ? plannedMinutes : undefined;
  const pace = plan ?? currentMinutes / 7;
  const days = Array.from({ length: 7 }, (_, index) => {
    const daysAhead = index + 1;
    const date = addDays(today, daysAhead);
    // Saved days age out of the rolling window as future days accrue planned time.
    const projected = plan === undefined ? currentMinutes * daysAhead / 7 : plan * daysAhead;
    const minutes = weekMinutes(eligible, date) + Math.floor(projected);
    return { date, minutes, ...goalProgress(minutes, goal) };
  });
  return { currentMinutes, loggedDays, pace, days };
}
