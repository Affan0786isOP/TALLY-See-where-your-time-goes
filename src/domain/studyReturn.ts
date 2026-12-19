import { addDays, isStudyDate } from './calendar';

export type StudyReturnSource =
  | { status: 'confirmed'; dates: readonly string[] }
  | { status: 'unavailable' | 'partial' | 'stale' };

type StudyReturn = { returnedOn: string; daysWithoutLog: number };

const DAY_MS = 86_400_000;
const MIN_INTERVENING_DAYS = 3;

// These are validated local calendar keys. Encoding them as UTC midnights
// measures intervening date labels, not the student's elapsed or missed time.
const calendarOrdinal = (date: string) => Date.parse(date + 'T00:00:00Z') / DAY_MS;

/** The most recent return after a gap in the known study logs, not attendance. */
export function latestStudyReturn(source: StudyReturnSource, today: string): StudyReturn | null {
  if (source.status !== 'confirmed' || !isStudyDate(today)) return null;
  // Do not invent a gap by skipping a malformed purportedly confirmed record.
  const dates = [...source.dates];
  if (!dates.every(isStudyDate)) return null;

  const distinctDates = [...new Set(dates.filter(date => date <= today))].sort();
  const first = addDays(today, -29);
  for (let i = distinctDates.length - 1; i > 0; i--) {
    const returnedOn = distinctDates[i]!;
    if (returnedOn < first) break;
    const previous = distinctDates[i - 1]!;
    const daysWithoutLog = calendarOrdinal(returnedOn) - calendarOrdinal(previous) - 1;
    if (daysWithoutLog >= MIN_INTERVENING_DAYS) return { returnedOn, daysWithoutLog };
  }
  return null;
}
