import { addDays, isStudyDate } from './calendar';
import type { PeriodComparisonSource } from './periodComparison';
import { weekDates } from './week';

type Day = { date: string; minutes: number };

const makeWeek = (through: string): Day[] => weekDates(through).map(date => ({ date, minutes: 0 }));

// Use exactly the verified comparison snapshot and the same two local-date windows.
export function dailyStudyActivity(source: PeriodComparisonSource, today: string) {
  if (source.kind !== 'confirmed-sessions' || !isStudyDate(today)) return null;

  const last = makeWeek(today);
  const previous = makeWeek(addDays(today, -7));
  const dayByDate = new Map([...previous, ...last].map(day => [day.date, day]));
  let hasLogs = false;

  for (const session of source.sessions) {
    const day = dayByDate.get(session.studyDate);
    if (day) {
      day.minutes += session.minutes;
      hasLogs = true;
    }
  }
  return { previous, last, hasLogs };
}

// Stable intensity bands rather than relative rank: editing one day never recolors another.
export function activityLevel(minutes: number) {
  return minutes >= 120 ? 4 : minutes >= 60 ? 3 : minutes >= 30 ? 2 : minutes > 0 ? 1 : 0;
}
