import { describe, expect, it } from 'vitest';
import {
  defaultPreferences, isPreferencesData, preferencesEqual, resetAppearance, revisionThresholdDays,
} from './preferences';
import { formatDate, formatMinutes, formatTime, weekDatesFor } from './preferencesFormat';
import { DUE_AFTER_DAYS } from './reminders';
import { weekDates } from './week';

describe('isPreferencesData', () => {
  it('accepts the defaults, which keep today’s behaviour', () => {
    const defaults = defaultPreferences();
    expect(isPreferencesData(defaults)).toBe(true);
    expect(defaults.reminders.revisionAfterDays).toBe(DUE_AFTER_DAYS);
    expect(defaults.formats.weekStart).toBe('rolling');
  });

  it('rejects non-objects, missing keys, extra keys and unknown values at every level', () => {
    const base = defaultPreferences();
    const bad: unknown[] = [
      null, 'x', [], undefined, new Date(), {},
      { ...base, extra: 1 },
      { ...base, theme: 'sepia' },
      { ...base, layout: 'dense' },
      { ...base, language: 'fr' },
      { ...base, language: 'hi' },
      { ...base, reminders: { ...base.reminders, revisionAfterDays: 6 } },
      { ...base, reminders: { ...base.reminders, revisionAfterDays: '3' } },
      { ...base, reminders: { ...base.reminders, snoozeDays: 2 } },
      { ...base, reminders: { ...base.reminders, backupEnabled: 'yes' } },
      { ...base, reminders: { ...base.reminders, extra: true } },
      { ...base, reminders: { revisionEnabled: true } },
      { ...base, formats: { ...base.formats, date: 'us' } },
      { ...base, formats: { ...base.formats, weekStart: 'friday' } },
      { ...base, formats: { ...base.formats, extra: 1 } },
      { ...base, formats: null },
      { theme: 'system', layout: 'standard', reminders: base.reminders, formats: base.formats },
    ];
    for (const value of bad) expect(isPreferencesData(value), JSON.stringify(value)).toBe(false);
  });

  it('rejects a key that is only inherited', () => {
    const { language, ...rest } = defaultPreferences();
    const inheriting = Object.assign(Object.create({ language }), rest);
    expect(isPreferencesData(inheriting)).toBe(false);
  });
});

describe('helpers', () => {
  it('resets only theme and layout', () => {
    const changed = {
      ...defaultPreferences(), theme: 'dark', layout: 'compact', language: 'en',
      reminders: { revisionEnabled: false, revisionAfterDays: 7, backupEnabled: false, snoozeDays: 7 },
      formats: { date: 'iso', time: '24h', duration: 'clock', weekStart: 'monday' },
    } as const;
    const reset = resetAppearance(changed);
    expect(reset).toEqual({ ...changed, theme: 'system', layout: 'standard' });
    expect(changed.theme).toBe('dark');
  });

  it('compares regardless of key order', () => {
    const a = defaultPreferences();
    const b = { language: a.language, formats: { weekStart: 'rolling', duration: 'compact', time: '12h', date: 'long' }, reminders: a.reminders, layout: a.layout, theme: a.theme } as const;
    expect(preferencesEqual(a, b)).toBe(true);
    expect(preferencesEqual(a, { ...a, layout: 'compact' })).toBe(false);
  });

  it('returns no revision threshold while revision reminders are off', () => {
    const on = defaultPreferences();
    expect(revisionThresholdDays(on)).toBe(3);
    expect(revisionThresholdDays({ ...on, reminders: { ...on.reminders, revisionEnabled: false } })).toBeNull();
  });
});

describe('display formats', () => {
  it('formats dates', () => {
    expect(formatDate('2026-03-09', 'long', 'en')).toBe('9 March 2026');
    expect(formatDate('2026-03-09', 'iso', 'en')).toBe('2026-03-09');
    expect(formatDate('2026-03-09', 'dmy', 'en')).toBe('09/03/2026');
    expect(formatDate('2026-03-09', 'mdy', 'en')).toBe('03/09/2026');
    expect(formatDate('garbage', 'dmy', 'en')).toBe('garbage');
  });

  it('formats times around midnight and noon', () => {
    const at = (h: number, m: number) => new Date(2026, 2, 9, h, m);
    expect(formatTime(at(0, 5), '12h')).toBe('12:05 am');
    expect(formatTime(at(12, 0), '12h')).toBe('12:00 pm');
    expect(formatTime(at(15, 5), '12h')).toBe('3:05 pm');
    expect(formatTime(at(0, 5), '24h')).toBe('00:05');
    expect(formatTime(at(15, 5), '24h')).toBe('15:05');
  });

  it('formats durations', () => {
    expect(formatMinutes(90, 'compact', 'en')).toBe('1 h 30 min');
    expect(formatMinutes(90, 'words', 'en')).toBe('1 hour 30 minutes');
    expect(formatMinutes(120, 'words', 'en')).toBe('2 hours');
    expect(formatMinutes(0, 'words', 'en')).toBe('0 minutes');
    expect(formatMinutes(45, 'words', 'en')).toBe('45 minutes');
    expect(formatMinutes(90, 'clock', 'en')).toBe('1:30');
    expect(formatMinutes(45, 'clock', 'en')).toBe('0:45');
  });

  it('computes the week containing today for each week start', () => {
    // 2026-12-20 is a Sunday.
    expect(weekDatesFor('2026-12-20', 'rolling')).toEqual(weekDates('2026-12-20'));
    expect(weekDatesFor('2026-12-20', 'sunday')[0]).toBe('2026-12-20');
    expect(weekDatesFor('2026-12-20', 'monday')).toEqual(
      ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    expect(weekDatesFor('2026-12-20', 'saturday')[0]).toBe('2026-12-19');
    expect(weekDatesFor('2026-12-23', 'monday')[0]).toBe('2026-12-21');
    expect(weekDatesFor('2026-12-23', 'monday')).toHaveLength(7);
  });

  it('crosses month and year boundaries', () => {
    expect(weekDatesFor('2027-01-01', 'monday')[0]).toBe('2026-12-28');
    expect(weekDatesFor('2027-01-01', 'monday')[6]).toBe('2027-01-03');
  });
});
