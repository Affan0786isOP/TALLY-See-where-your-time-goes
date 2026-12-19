import { addDays, isStudyDate } from './calendar';
import type { Session } from './session';
import { weekDates, weekMinutes } from './week';

export type PeriodComparisonSource =
  | { kind: 'confirmed-sessions'; sessions: readonly Session[] }
  | { kind: 'unavailable' };

type Range = { from: string; through: string };
type Period = Range & { minutes: number; sessionCount: number };
type Change = { direction: 'more' | 'less' | 'same'; minutes: number };

type Result =
  | { kind: 'invalid-date' }
  | { kind: 'unavailable'; current: Range; previous: Range }
  | { kind: 'ready'; current: Period; previous: Period; change: Change | null };

function period(sessions: readonly Session[], range: Range): Period {
  const days = new Set(weekDates(range.through));
  const sessionCount = sessions.reduce((count, session) => count + Number(days.has(session.studyDate)), 0);
  return { ...range, minutes: weekMinutes(sessions, range.through), sessionCount };
}

/**
 * Compare adjacent rolling windows using the caller's local date key and
 * complete, verified confirmed-session snapshot. Neither a missing snapshot
 * nor a period with no logs implies no studying occurred.
 */
export function compareStudyPeriods(source: PeriodComparisonSource, today: string): Result {
  if (!isStudyDate(today)) return { kind: 'invalid-date' };

  const previousEnd = addDays(today, -7);
  const currentRange = { from: weekDates(today)[0]!, through: today };
  const previousRange = { from: weekDates(previousEnd)[0]!, through: previousEnd };
  if (source.kind === 'unavailable') return { kind: 'unavailable', current: currentRange, previous: previousRange };

  const current = period(source.sessions, currentRange);
  const previous = period(source.sessions, previousRange);
  const difference = current.minutes - previous.minutes;
  const change: Change | null = current.sessionCount > 0 && previous.sessionCount > 0 ? {
    direction: difference > 0 ? 'more' : difference < 0 ? 'less' : 'same',
    minutes: Math.abs(difference),
  } : null;
  return { kind: 'ready', current, previous, change };
}
