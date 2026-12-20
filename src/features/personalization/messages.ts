import type { Language } from '../../domain/preferences';

// English is the only approved catalog. To add a language, add its code to
// APPROVED_LANGUAGES, a reviewed catalog below with every key, and its locale in
// src/domain/preferencesFormat.ts. The compiler rejects an incomplete catalog.
const en = {
  title: 'Preferences',
  intro: 'Choose how Tally looks and behaves on this device. Your study records are never changed here.',

  appearance: 'Appearance',
  theme: 'Theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  layout: 'Dashboard layout',
  'layout.standard': 'Standard',
  'layout.compact': 'Compact',
  layoutHint: 'Compact only tightens the gaps between Dashboard sections. Text and buttons keep their size.',
  resetAppearance: 'Reset appearance',
  resetScope: 'Returns to System theme and Standard layout. Reminders, formats, language and study data are not affected.',
  resetDone: 'Appearance reset to System theme and Standard layout.',

  reminders: 'Reminders',
  revisionEnabled: 'Remind me to revise subjects',
  revisionAfterDays: 'Subject is due after',
  days: '{count} days',
  day: '{count} day',
  backupEnabled: 'Remind me to back up my data',
  snoozeDays: 'First backup snooze option',
  remindersHint: 'Turning a reminder off hides it. It never deletes your records.',

  formats: 'Date, time and week',
  'format.date': 'Date',
  'date.long': 'Long',
  'date.iso': 'Year first',
  'date.dmy': 'Day first',
  'date.mdy': 'Month first',
  'format.time': 'Time',
  'time.12h': '12-hour',
  'time.24h': '24-hour',
  'format.duration': 'Study time',
  'duration.compact': 'Short',
  'duration.words': 'Words',
  'duration.clock': 'Hours and minutes',
  'format.weekStart': 'Report week (the goal always uses the last 7 days)',
  'week.rolling': 'Last 7 days',
  'week.monday': 'Starts Monday',
  'week.sunday': 'Starts Sunday',
  'week.saturday': 'Starts Saturday',
  example: 'Example: {date}, {time}, {duration}',

  language: 'Language',
  languageHint: 'More languages will appear here once their wording has been reviewed.',

  save: 'Save preferences',
  saving: 'Saving…',
  saved: 'Preferences saved.',
  unsaved: 'You have unsaved changes.',
  saveFailed: 'Could not save preferences. Your changes are still here; try again.',
};

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

const catalogs: Record<Language, Messages> = { en };

export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

export function createTranslator(language: Language): Translate {
  const catalog = catalogs[language] ?? catalogs.en;
  return (key, values) =>
    catalog[key].replace(/\{(\w+)\}/g, (match, name: string) => String(values?.[name] ?? match));
}

export const languageNames: Record<Language, string> = { en: 'English' };
