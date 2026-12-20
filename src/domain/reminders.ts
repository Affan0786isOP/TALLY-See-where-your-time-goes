import { compareSubjectKeys, subjectKey, subjectLabels } from './entry';
import type { Session } from './session';

// Revision and goal feedback (5.6, 5.8). Pure calendar-date math on local date keys.
export const DUE_AFTER_DAYS = 3;

export interface DueSubject {
  key: string;
  subject: string;
  date: string;
  days: number;
}

const DAY_MS = 86_400_000;
// UTC midnights of two date keys are always a whole number of days apart, so DST cannot skew it.
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

// Every subject whose latest study date is at least three days old, longest gap first.
export function dueSubjects(sessions: readonly Session[], today: string, afterDays = DUE_AFTER_DAYS): DueSubject[] {
  const past = sessions.filter(session => session.studyDate <= today);
  const labels = subjectLabels(past);
  const latest = new Map<string, string>();
  for (const { subject, studyDate } of past) {
    const key = subjectKey(subject);
    if ((latest.get(key) ?? '') < studyDate) latest.set(key, studyDate);
  }
  return [...latest]
    .map(([key, date]) => ({ key, subject: labels.get(key)!, date, days: daysBetween(date, today) }))
    .filter(due => due.days >= afterDays)
    .sort((a, b) => b.days - a.days || compareSubjectKeys(a.key, b.key));
}

export const dueSentence = ({ subject, days }: Pick<DueSubject, 'subject' | 'days'>) =>
  `You haven't studied ${subject} for ${days} days. Time to revise it!`;

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

// One unit reads in full words; hours with minutes stay compact.
function spoken(minutes: number, minutesUnit: 'minute' | 'min'): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h} h ${m} min`;
  if (h > 0) return plural(h, 'hour');
  return minutesUnit === 'min' ? `${m} min` : plural(m, 'minute');
}

export function goalFeedback(studied: number, goal: number, duration: typeof spoken = spoken): { reached: boolean; text: string } {
  if (studied < goal) return { reached: false, text: `You're ${duration(goal - studied, 'minute')} short of this week's target.` };
  const over = studied - goal;
  return { reached: true, text: over > 0 ? `Weekly goal reached! ${duration(over, 'min')} over` : 'Weekly goal reached!' };
}
