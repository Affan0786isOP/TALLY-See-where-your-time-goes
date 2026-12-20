import { addDays } from './calendar';
import type { DateFormat, DurationFormat, Language, TimeFormat, WeekStart } from './preferences';
import { formatDuration as formatCompactDuration, weekDates } from './week';

// One BCP 47 tag per approved language. Month names and unit words come from Intl, so a
// reviewed language only needs an entry here and a message catalog.
const LOCALE: Record<Language, string> = { en: 'en-GB' };

const pad = (n: number) => String(n).padStart(2, '0');

/** `key` is a local date key (YYYY-MM-DD) as used everywhere else in the app. */
export function formatDate(key: string, format: DateFormat, language: Language): string {
  const [year, month, day] = key.split('-');
  if (!year || !month || !day) return key;
  switch (format) {
    case 'iso': return key;
    case 'dmy': return `${day}/${month}/${year}`;
    case 'mdy': return `${month}/${day}/${year}`;
    case 'long':
      return new Intl.DateTimeFormat(LOCALE[language], {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
      }).format(new Date(`${key}T00:00:00Z`));
  }
}

/** Local wall-clock time of `date`. */
export function formatTime(date: Date, format: TimeFormat): string {
  const hours = date.getHours();
  const minutes = pad(date.getMinutes());
  if (format === '24h') return `${pad(hours)}:${minutes}`;
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'am' : 'pm'}`;
}

export function formatMinutes(minutes: number, format: DurationFormat, language: Language): string {
  if (format === 'compact') return formatCompactDuration(minutes);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (format === 'clock') return `${h}:${pad(m)}`;
  const unit = (value: number, name: 'hour' | 'minute') =>
    new Intl.NumberFormat(LOCALE[language], { style: 'unit', unit: name, unitDisplay: 'long' }).format(value);
  const parts = [h > 0 && unit(h, 'hour'), (m > 0 || h === 0) && unit(m, 'minute')];
  return parts.filter(Boolean).join(' ');
}

const WEEKDAY: Record<Exclude<WeekStart, 'rolling'>, number> = { sunday: 0, monday: 1, saturday: 6 };

/**
 * The seven dates counted as "this week" containing `today`. `rolling` is today and the six
 * preceding dates (the existing behaviour); the others begin on the chosen weekday and may
 * include dates after today.
 */
export function weekDatesFor(today: string, weekStart: WeekStart): string[] {
  if (weekStart === 'rolling') return weekDates(today);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = addDays(today, -((weekday - WEEKDAY[weekStart] + 7) % 7));
  return Array.from({ length: 7 }, (_, day) => addDays(start, day));
}
