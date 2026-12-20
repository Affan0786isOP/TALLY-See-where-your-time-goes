import type { DateFormat, DurationFormat } from '../../domain/preferences';
import { formatDate, formatMinutes } from '../../domain/preferencesFormat';
import type { Session } from '../../domain/session';
import { formatDuration } from '../../domain/week';

export interface DayGroup { date: string; minutes: number; sessions: Session[] }

// 5.1: newest day first; within a day newest creation first; exact ties by ascending ID so order never shifts.
const newestFirst = (a: Session, b: Session) =>
  b.createdAt - a.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function groupByDay(sessions: readonly Session[]): DayGroup[] {
  const byDate = new Map<string, Session[]>();
  for (const session of sessions) {
    const day = byDate.get(session.studyDate);
    if (day) day.push(session);
    else byDate.set(session.studyDate, [session]);
  }
  return [...byDate]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, list]) => ({
      date,
      minutes: list.reduce((sum, s) => sum + s.minutes, 0),
      sessions: list.sort(newestFirst),
    }));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayText = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m! - 1]} ${y}`;
};

// One-line identity for accessible names and dialogs: subject, topic, date, duration.
export const sessionLabel = (s: Session, format = { date: dayText, minutes: formatDuration }) =>
  [s.subject, s.topic, format.date(s.studyDate), format.minutes(s.minutes)].filter(Boolean).join(' · ');

export interface Formatters {
  date: (key: string) => string;
  minutes: (minutes: number) => string;
  /** Per-session length; the built-in form is "N min". */
  row: (minutes: number) => string;
}

const DEFAULT_FORMATTERS: Formatters = { date: dayText, minutes: formatDuration, row: (m) => `${m} min` };

// The 'long' date and 'compact' duration choices are History's existing output, so default
// preferences render exactly as before.
export function historyFormatters(date: DateFormat | undefined, duration: DurationFormat | undefined): Formatters {
  if (!date || !duration) return DEFAULT_FORMATTERS;
  const minutes = duration === 'compact' ? formatDuration : (m: number) => formatMinutes(m, duration, 'en');
  return {
    date: date === 'long' ? dayText : (key) => formatDate(key, date, 'en'),
    minutes,
    row: duration === 'compact' ? DEFAULT_FORMATTERS.row : minutes,
  };
}
