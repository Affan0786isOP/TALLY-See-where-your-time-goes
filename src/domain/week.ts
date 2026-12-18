import { addDays } from './calendar';
import type { Session } from './session';

// Rolling window: today plus the six preceding local dates (5.3).
export const weekDates = (today: string) => Array.from({ length: 7 }, (_, day) => addDays(today, day - 6));

export function weekMinutes(sessions: readonly Session[], today: string): number {
  const dates = new Set(weekDates(today));
  return sessions.reduce((sum, session) => dates.has(session.studyDate) ? sum + session.minutes : sum, 0);
}

const percentOfGoal = (minutes: number, goal: number) => (100 * minutes) / goal;

export function percentText(minutes: number, goal: number): string {
  const whole = Math.floor(percentOfGoal(minutes, goal));
  return `${whole < 1000 ? whole : whole.toLocaleString('en-US')}%`;
}

export function goalProgress(minutes: number, goal: number) {
  return {
    percent: percentText(minutes, goal),
    fill: Math.min(100, percentOfGoal(minutes, goal)),
    remaining: Math.max(0, goal - minutes),
    reached: minutes >= goal,
  };
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

// Preview of the weekly total after saving; null when the entry falls outside the window.
export function projectWeek(
  sessions: readonly Session[],
  goal: number,
  today: string,
  proposal: { date: string; minutes: number },
  excludeId?: string,
): { minutes: number; percent: string } | null {
  if (!weekDates(today).includes(proposal.date)) return null;
  const minutes = weekMinutes(sessions.filter((s) => s.id !== excludeId), today) + proposal.minutes;
  return { minutes, percent: percentText(minutes, goal) };
}
