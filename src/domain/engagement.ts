import { addDays, isStudyDate } from './calendar';
import { whole, type Session } from './session';
import { formatDuration } from './week';

// Optional, local-only engagement. Every feature is off until the student opts in and
// nothing here edits or depends on stored sessions: all values are derived on demand.
export interface ProgressOptions {
  streaks: boolean;
  recap: boolean;
  milestones: boolean;
  personalBests: boolean;
  celebrations: boolean;
  /** Planned rest dates: strictly ascending valid study dates. */
  restDates: readonly string[];
}

export const MAX_REST_DATES = 60;
export const DEFAULT_PROGRESS_OPTIONS: ProgressOptions = {
  streaks: false, recap: false, milestones: false, personalBests: false, celebrations: false, restDates: [],
};

const KEYS = ['celebrations', 'milestones', 'personalBests', 'recap', 'restDates', 'streaks'];

export function isProgressOptions(value: unknown): value is ProgressOptions {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as Record<string, unknown>;
  const keys = Object.keys(o).sort();
  if (keys.length !== KEYS.length || keys.some((key, i) => key !== KEYS[i])) return false;
  const rest = o.restDates;
  return ['streaks', 'recap', 'milestones', 'personalBests', 'celebrations'].every(key => typeof o[key] === 'boolean')
    && Array.isArray(rest) && rest.length <= MAX_REST_DATES
    && [...rest].every((date, i) => isStudyDate(date) && (i === 0 || (rest[i - 1] as string) < date));
}

/** Adds a valid, new rest date in order; null when it is invalid, a duplicate, or over the cap. */
export function addRestDate(dates: readonly string[], date: string): string[] | null {
  if (!isStudyDate(date) || dates.includes(date) || dates.length >= MAX_REST_DATES) return null;
  return [...dates, date].sort();
}

// Only valid study dates through today and valid logged minutes contribute to progress.
const confirmed = (sessions: readonly Session[], today: string) =>
  isStudyDate(today)
    ? sessions.filter(s => isStudyDate(s.studyDate) && s.studyDate <= today && whole(s.minutes, 1440))
    : [];

// True when every date strictly between a and b is a planned rest date.
function bridged(a: string, b: string, rest: ReadonlySet<string>): boolean {
  for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) if (!rest.has(d)) return false;
  return true;
}

/** Consecutive study dates where planned rest dates neither extend nor break a run. */
export function progressStreak(sessions: readonly Session[], today: string, restDates: readonly string[]) {
  const rest = new Set(restDates);
  const dates = [...new Set(confirmed(sessions, today).map(s => s.studyDate))]
    .filter(date => !rest.has(date)).sort();
  let longest = 0;
  let run = 0;
  let last = '';
  for (const date of dates) {
    run = last && bridged(last, date, rest) ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = date;
  }
  // Today itself may still be unstudied (or a rest day) without ending the run.
  const alive = last !== '' && (last === today || bridged(last, today, rest));
  return { current: alive ? run : 0, longest };
}

export interface Milestone { id: string; label: string }

const DAY_STEPS = [10, 25, 50, 100, 200, 365];
const HOUR_STEPS = [10, 25, 50, 100, 250, 500, 1000];

/** Reached milestones only; no countdown or next target, to keep it pressure-free. */
export function milestonesReached(sessions: readonly Session[], today: string): Milestone[] {
  const done = confirmed(sessions, today);
  const days = new Set(done.map(s => s.studyDate)).size;
  const hours = Math.floor(done.reduce((sum, s) => sum + s.minutes, 0) / 60);
  return [
    ...DAY_STEPS.filter(n => days >= n).map(n => ({ id: `days-${n}`, label: `${n} study days logged` })),
    ...HOUR_STEPS.filter(n => hours >= n).map(n => ({ id: `hours-${n}`, label: `${n} hours logged` })),
  ];
}

/** Milestones that today's sessions are what crossed (static; nothing is stored as "seen"). */
export function milestonesReachedToday(sessions: readonly Session[], today: string): Milestone[] {
  const before = new Set(milestonesReached(sessions.filter(s => s.studyDate !== today), today).map(m => m.id));
  return milestonesReached(sessions, today).filter(m => !before.has(m.id));
}

export interface PersonalBests {
  /** Best single day, and best rolling 7 days ending on that date. Null with no sessions. */
  day: { date: string; minutes: number } | null;
  week: { endDate: string; minutes: number } | null;
}

export function personalBests(sessions: readonly Session[], today: string): PersonalBests {
  const perDay = new Map<string, number>();
  for (const s of confirmed(sessions, today)) perDay.set(s.studyDate, (perDay.get(s.studyDate) ?? 0) + s.minutes);
  let day: PersonalBests['day'] = null;
  let week: PersonalBests['week'] = null;
  for (const [date, minutes] of [...perDay].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!day || minutes > day.minutes) day = { date, minutes };
    let total = 0;
    for (let i = 0; i < 7; i++) total += perDay.get(addDays(date, -i)) ?? 0;
    if (!week || total > week.minutes) week = { endDate: date, minutes: total };
  }
  return { day, week };
}

/**
 * Aggregate-only text for the shared-data preview. Never includes subjects, topics,
 * dates, rest days or per-session data, and only covers categories the student enabled.
 */
export function sharePreviewLines(sessions: readonly Session[], today: string, options: ProgressOptions): string[] {
  const done = confirmed(sessions, today);
  const lines: string[] = [];
  if (done.length) {
    const days = new Set(done.map(s => s.studyDate)).size;
    lines.push(`${days} study ${days === 1 ? 'day' : 'days'} logged, ${formatDuration(done.reduce((n, s) => n + s.minutes, 0))} in total`);
  }
  if (options.streaks) {
    const { longest } = progressStreak(sessions, today, options.restDates);
    if (longest) lines.push(`Longest run: ${longest} ${longest === 1 ? 'day' : 'days'}`);
  }
  if (options.personalBests) {
    const { day, week } = personalBests(sessions, today);
    if (day) lines.push(`Best day: ${formatDuration(day.minutes)}`);
    if (week) lines.push(`Best 7 days: ${formatDuration(week.minutes)}`);
  }
  if (options.milestones) lines.push(...milestonesReached(sessions, today).slice(-3).map(m => m.label));
  return lines;
}
