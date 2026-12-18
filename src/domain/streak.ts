import { addDays } from './calendar';
import type { Session } from './session';
import { weekDates } from './week';

// 5.9 B3: runs of consecutive local study dates across every subject.
// Future-dated sessions (clock moved back) are excluded from current calculations (5.10).
export function computeStreak(sessions: readonly Session[], today: string): { current: number; longest: number } {
  const dates = [...new Set(sessions.map((s) => s.studyDate).filter((d) => d <= today))].sort();
  let longest = 0;
  let run = 0;
  let last = '';
  for (const date of dates) {
    run = last && addDays(last, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = date;
  }
  const alive = last === today || (last !== '' && addDays(last, 1) === today);
  return { current: alive ? run : 0, longest };
}

export function weekStrip(sessions: readonly Session[], today: string): { date: string; studied: boolean }[] {
  const studied = new Set(sessions.map((s) => s.studyDate));
  return weekDates(today).map((date) => ({ date, studied: studied.has(date) }));
}
