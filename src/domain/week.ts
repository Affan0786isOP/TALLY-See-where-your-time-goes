import { addDays } from './calendar';
import type { Session } from './session';

// Rolling window: today plus the six preceding local dates (5.3).
const inWindow = (date: string, today: string) => date <= today && date >= addDays(today, -6);

export function weekMinutes(sessions: readonly Session[], today: string): number {
  return sessions.reduce((sum, s) => (inWindow(s.studyDate, today) ? sum + s.minutes : sum), 0);
}

export const percentText = (minutes: number, goal: number) => `${Math.floor((100 * minutes) / goal)}%`;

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
  if (!inWindow(proposal.date, today)) return null;
  const minutes = weekMinutes(sessions.filter((s) => s.id !== excludeId), today) + proposal.minutes;
  return { minutes, percent: percentText(minutes, goal) };
}
