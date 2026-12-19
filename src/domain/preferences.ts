// Student preferences (V17-001..006). Pure data and validation: no storage, DOM or clock.
// Only values listed here are accepted, so a saved record can never smuggle in unrelated data.

export const THEMES = ['system', 'light', 'dark'] as const;
export const LAYOUTS = ['standard', 'compact'] as const;
export const DATE_FORMATS = ['long', 'iso', 'dmy', 'mdy'] as const;
export const TIME_FORMATS = ['12h', '24h'] as const;
export const DURATION_FORMATS = ['compact', 'words', 'clock'] as const;
export const WEEK_STARTS = ['rolling', 'monday', 'sunday', 'saturday'] as const;
export const REVISION_DAY_CHOICES = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30] as const;
export const SNOOZE_DAY_CHOICES = [1, 3, 7] as const;
// Only English has reviewed copy. Add a code here only together with a reviewed catalog in
// src/features/personalization/messages.ts.
export const APPROVED_LANGUAGES = ['en'] as const;

export type Theme = (typeof THEMES)[number];
export type Layout = (typeof LAYOUTS)[number];
export type DateFormat = (typeof DATE_FORMATS)[number];
export type TimeFormat = (typeof TIME_FORMATS)[number];
export type DurationFormat = (typeof DURATION_FORMATS)[number];
export type WeekStart = (typeof WEEK_STARTS)[number];
export type Language = (typeof APPROVED_LANGUAGES)[number];

export interface PreferencesData {
  theme: Theme;
  layout: Layout;
  reminders: {
    revisionEnabled: boolean;
    /** Days since the last session before a subject is due for revision. */
    revisionAfterDays: (typeof REVISION_DAY_CHOICES)[number];
    backupEnabled: boolean;
    /** Default length when the student snoozes a reminder. */
    snoozeDays: (typeof SNOOZE_DAY_CHOICES)[number];
  };
  formats: { date: DateFormat; time: TimeFormat; duration: DurationFormat; weekStart: WeekStart };
  language: Language;
}

// Matches today's behaviour: system theme, standard spacing, 3-day revision gap, rolling week.
export const defaultPreferences = (): PreferencesData => ({
  theme: 'system',
  layout: 'standard',
  reminders: { revisionEnabled: true, revisionAfterDays: 3, backupEnabled: true, snoozeDays: 1 },
  formats: { date: 'long', time: '12h', duration: 'compact', weekStart: 'rolling' },
  language: 'en',
});

type Rec = Record<string, unknown>;

const isPlain = (value: unknown): value is Rec => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};
const hasExactKeys = (value: Rec, keys: readonly string[]) => {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every(key => Object.hasOwn(value, key));
};
const oneOf = (choices: readonly unknown[], value: unknown) => choices.includes(value);

/** Strict: exact keys at every level, known values only, no coercion. */
export function isPreferencesData(value: unknown): value is PreferencesData {
  if (!isPlain(value) || !hasExactKeys(value, ['theme', 'layout', 'reminders', 'formats', 'language'])) return false;
  const { reminders, formats } = value;
  return oneOf(THEMES, value.theme)
    && oneOf(LAYOUTS, value.layout)
    && oneOf(APPROVED_LANGUAGES, value.language)
    && isPlain(reminders)
    && hasExactKeys(reminders, ['revisionEnabled', 'revisionAfterDays', 'backupEnabled', 'snoozeDays'])
    && typeof reminders.revisionEnabled === 'boolean'
    && typeof reminders.backupEnabled === 'boolean'
    && oneOf(REVISION_DAY_CHOICES, reminders.revisionAfterDays)
    && oneOf(SNOOZE_DAY_CHOICES, reminders.snoozeDays)
    && isPlain(formats)
    && hasExactKeys(formats, ['date', 'time', 'duration', 'weekStart'])
    && oneOf(DATE_FORMATS, formats.date)
    && oneOf(TIME_FORMATS, formats.time)
    && oneOf(DURATION_FORMATS, formats.duration)
    && oneOf(WEEK_STARTS, formats.weekStart);
}

/** Resets only the two visual values; reminders, formats and language are kept. */
export function resetAppearance(preferences: PreferencesData): PreferencesData {
  const { theme, layout } = defaultPreferences();
  return { ...preferences, theme, layout };
}

// Field by field so a record read back with a different key order still compares equal.
export const preferencesEqual = (a: PreferencesData, b: PreferencesData) =>
  a.theme === b.theme && a.layout === b.layout && a.language === b.language
  && a.reminders.revisionEnabled === b.reminders.revisionEnabled
  && a.reminders.revisionAfterDays === b.reminders.revisionAfterDays
  && a.reminders.backupEnabled === b.reminders.backupEnabled
  && a.reminders.snoozeDays === b.reminders.snoozeDays
  && a.formats.date === b.formats.date && a.formats.time === b.formats.time
  && a.formats.duration === b.formats.duration && a.formats.weekStart === b.formats.weekStart;

/** Days before a subject is due for revision, or null when revision reminders are off. */
export const revisionThresholdDays = (preferences: PreferencesData): number | null =>
  preferences.reminders.revisionEnabled ? preferences.reminders.revisionAfterDays : null;
