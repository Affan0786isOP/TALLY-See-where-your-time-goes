import { describe, expect, it } from 'vitest';
import { addDays } from './calendar';
import {
  DEFAULT_PROGRESS_OPTIONS, MAX_REST_DATES, addRestDate, isProgressOptions, milestonesReached,
  milestonesReachedToday, personalBests, progressStreak, sharePreviewLines, type ProgressOptions,
} from './engagement';
import type { Session } from './session';

const TODAY = '2026-12-19';
const row = (studyDate: string, minutes = 30, subject = 'Fictional notes'): Session => ({
  studyDate, id: crypto.randomUUID(), subject, minutes, confidence: 4, createdAt: 1,
});
const on = (...o: Partial<ProgressOptions>[]): ProgressOptions => Object.assign({}, DEFAULT_PROGRESS_OPTIONS, ...o);

describe('isProgressOptions', () => {
  it('accepts defaults and rejects extra, missing, non-boolean, unordered, duplicate or invalid values', () => {
    expect(isProgressOptions(DEFAULT_PROGRESS_OPTIONS)).toBe(true);
    expect(isProgressOptions(on({ restDates: ['2026-12-01', '2026-12-02'] }))).toBe(true);
    expect(isProgressOptions({ ...DEFAULT_PROGRESS_OPTIONS, extra: true })).toBe(false);
    expect(isProgressOptions({ ...DEFAULT_PROGRESS_OPTIONS, streaks: 'yes' })).toBe(false);
    expect(isProgressOptions({ ...DEFAULT_PROGRESS_OPTIONS, recap: undefined })).toBe(false);
    expect(isProgressOptions({ streaks: false })).toBe(false);
    expect(isProgressOptions(on({ restDates: ['2026-12-02', '2026-12-01'] }))).toBe(false);
    expect(isProgressOptions(on({ restDates: ['2026-12-01', '2026-12-01'] }))).toBe(false);
    expect(isProgressOptions(on({ restDates: ['2026-02-30'] }))).toBe(false);
    expect(isProgressOptions(on({ restDates: Array<string>(1) }))).toBe(false);
    expect(isProgressOptions(null)).toBe(false);
    expect(isProgressOptions([])).toBe(false);
    const many = Array.from({ length: MAX_REST_DATES + 1 }, (_, i) => addDays(TODAY, i));
    expect(isProgressOptions(on({ restDates: many.slice(1) }))).toBe(true);
    expect(isProgressOptions(on({ restDates: many }))).toBe(false);
  });
});

describe('addRestDate', () => {
  it('keeps order and refuses invalid, duplicate and over-cap dates', () => {
    expect(addRestDate(['2026-12-10'], '2026-12-05')).toEqual(['2026-12-05', '2026-12-10']);
    expect(addRestDate(['2026-12-10'], '2026-12-10')).toBeNull();
    expect(addRestDate([], 'nope')).toBeNull();
    expect(addRestDate(Array.from({ length: MAX_REST_DATES }, (_, i) => `2027-02-${i}`), '2026-12-05')).toBeNull();
  });
});

describe('progressStreak', () => {
  it('matches a plain run and ends when a day is missed without a planned rest', () => {
    const s = [row('2026-12-17'), row('2026-12-18'), row('2026-12-19')];
    expect(progressStreak(s, TODAY, [])).toEqual({ current: 3, longest: 3 });
    expect(progressStreak([row('2026-12-15'), row('2026-12-17')], TODAY, [])).toEqual({ current: 0, longest: 1 });
  });
  it('bridges planned rest days without counting them', () => {
    const s = [row('2026-12-16'), row('2026-12-18')];
    expect(progressStreak(s, TODAY, ['2026-12-17'])).toEqual({ current: 2, longest: 2 });
    // Today is a rest day with no log yet: the run is still alive.
    expect(progressStreak([row('2026-12-18')], TODAY, ['2026-12-19'])).toEqual({ current: 1, longest: 1 });
    expect(progressStreak([row('2026-12-16')], TODAY, ['2026-12-17', '2026-12-18'])).toEqual({ current: 1, longest: 1 });
  });
  it('keeps dates marked as rest out of the streak even when they have saved sessions', () => {
    const sessions = [row('2024-03-02'), row('2024-03-01'), row('2024-02-29'), row('2024-02-28'), row('2024-02-28')];
    expect(progressStreak(sessions, '2024-03-02', ['2024-02-29', '2024-03-02']))
      .toEqual({ current: 2, longest: 2 });
    expect(progressStreak([row(TODAY)], TODAY, [TODAY])).toEqual({ current: 0, longest: 0 });
  });
  it('ignores future-dated rows and invalid today', () => {
    expect(progressStreak([row('2026-12-25')], TODAY, [])).toEqual({ current: 0, longest: 0 });
    expect(progressStreak([row('2026-12-18')], 'bad', [])).toEqual({ current: 0, longest: 0 });
  });
});

describe('milestones', () => {
  it('lists only reached milestones and reconciles when sessions are deleted', () => {
    const ten = Array.from({ length: 10 }, (_, i) => row(`2026-12-${String(i + 1).padStart(2, '0')}`, 60));
    expect(milestonesReached(ten, TODAY).map(m => m.id)).toEqual(['days-10', 'hours-10']);
    expect(milestonesReached(ten.slice(1), TODAY)).toEqual([]);
  });
  it('reports only what today crossed', () => {
    const nine = Array.from({ length: 9 }, (_, i) => row(`2026-12-${String(i + 1).padStart(2, '0')}`, 10));
    const withToday = [...nine, row(TODAY, 10)];
    expect(milestonesReachedToday(withToday, TODAY).map(m => m.id)).toEqual(['days-10']);
    expect(milestonesReachedToday([...withToday, row('2026-12-20')], TODAY).map(m => m.id)).toEqual(['days-10']);
    expect(milestonesReachedToday(nine, TODAY)).toEqual([]);
  });
  it('combines same-day minutes at the exact threshold and excludes invalid or future sessions', () => {
    const before = [row('2026-12-17', 299), row('2026-12-18', 299)];
    const partial = [...before, row(TODAY, 1), row('2026-12-20', 60), row('2026-11-31', 60), row(TODAY, NaN)];
    expect(milestonesReached(partial, TODAY)).toEqual([]);
    expect(milestonesReachedToday([...partial, row(TODAY, 1)], TODAY).map(m => m.id)).toEqual(['hours-10']);
    expect(milestonesReachedToday([...before, row('2026-12-18', 2), row(TODAY, 60)], TODAY)).toEqual([]);
  });
});

describe('personalBests', () => {
  it('finds the best day and rolling week, merging same-day sessions, and handles none', () => {
    expect(personalBests([], TODAY)).toEqual({ day: null, week: null });
    const s = [row('2026-12-01', 40), row('2026-12-01', 50), row('2026-12-10', 20), row('2026-12-12', 30)];
    expect(personalBests(s, TODAY)).toEqual({
      day: { date: '2026-12-01', minutes: 90 }, week: { endDate: '2026-12-01', minutes: 90 },
    });
    // Editing the best day down moves the record; it is never stored.
    expect(personalBests(s.slice(2), TODAY).day).toEqual({ date: '2026-12-12', minutes: 30 });
    expect(personalBests(s.slice(2), TODAY).week).toEqual({ endDate: '2026-12-12', minutes: 50 });
  });
});

describe('sharePreviewLines', () => {
  it('is aggregate-only and follows opt-outs', () => {
    const s = [row('2026-12-18', 90, 'Secret Subject'), row('2026-12-19', 30, 'Secret Subject')];
    const all = sharePreviewLines(s, TODAY, on({ streaks: true, personalBests: true, milestones: true, restDates: ['2026-12-01'] }));
    expect(all).toEqual(['2 study days logged, 2 h in total', 'Longest run: 2 days', 'Best day: 1 h 30 min', 'Best 7 days: 2 h']);
    const text = all.join('\n');
    expect(text).not.toMatch(/Secret|2026|12-0/);
    expect(sharePreviewLines(s, TODAY, DEFAULT_PROGRESS_OPTIONS)).toEqual(['2 study days logged, 2 h in total']);
    expect(sharePreviewLines([], TODAY, DEFAULT_PROGRESS_OPTIONS)).toEqual([]);
  });
  it('keeps saved study time from planned rest dates in the totals and records', () => {
    const sessions = [row('2026-12-18', 30), row(TODAY, 570)];
    const options = on({ restDates: [TODAY], streaks: true, milestones: true, personalBests: true });
    expect(sharePreviewLines(sessions, TODAY, options)).toEqual([
      '2 study days logged, 10 h in total', 'Longest run: 1 day', 'Best day: 9 h 30 min', 'Best 7 days: 10 h',
      '10 hours logged',
    ]);
  });
});
