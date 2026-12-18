import { fullDay, splitDays } from '../../tests/fixtures/corrections';
import { addDays, formatDateLong, toDateKey } from './calendar';
import { formatDuration, goalProgress, percentText, projectWeek, weekDates, weekMinutes } from './week';
import type { Session } from './session';

const TODAY = '2026-12-16';
const make = (studyDate: string, minutes: number, id = studyDate + minutes): Session => ({
  id, createdAt: 1, studyDate, minutes, confidence: 3, subject: 'Maths',
});

describe('calendar helpers', () => {
  it('formats a local date key without UTC shifts', () => {
    expect(toDateKey(new Date(2026, 11, 16, 0, 5))).toBe('2026-12-16');
    expect(toDateKey(new Date(2026, 11, 16, 23, 59))).toBe('2026-12-16');
  });
  it('adds days across month and year edges', () => {
    expect(addDays('2026-12-16', -6)).toBe('2026-12-10');
    expect(addDays('2026-01-02', -6)).toBe('2025-12-27');
  });
  it('writes long dates without zero padding', () => {
    expect(formatDateLong('2026-12-16')).toBe('16 December 2026');
    expect(formatDateLong('2000-01-01')).toBe('1 January 2000');
  });
});

describe('weekly figures (5.3, 5.7)', () => {
  it('counts only today and the preceding six local dates', () => {
    const sessions = [make('2026-12-09', 50), make('2026-12-10', 30), make(TODAY, 15), make('2026-12-17', 99)];
    expect(weekMinutes(sessions, TODAY)).toBe(45);
  });
  it('DT-03–04: returns seven calendar keys across a year boundary and leap day', () => {
    expect(weekDates('2027-01-03')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
    expect(weekDates('2028-03-01')).toEqual([
      '2028-02-24', '2028-02-25', '2028-02-26', '2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01',
    ]);
  });
  it('F5-01: counts 45 min on the first day of the window with 60 today as 105', () => {
    expect(weekMinutes([make('2026-12-10', 45), make(TODAY, 60)], TODAY)).toBe(105);
  });
  it('F5-02: leaves out 45 min dated the day before the window', () => {
    expect(weekMinutes([make('2026-12-09', 45), make(TODAY, 60)], TODAY)).toBe(60);
  });
  it('DT-02: just after local midnight the window is 11–17 December and 10 December drops out', () => {
    const today = toDateKey(new Date(2026, 11, 17, 0, 1));
    expect(today).toBe('2026-12-17');
    expect(weekDates(today)).toEqual([
      '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17',
    ]);
    expect(weekMinutes([make('2026-12-10', 45), make(TODAY, 60)], today)).toBe(60);
  });
  it('DT-06: dates either side of a 23-hour DST day stay consecutive calendar days', () => {
    const midnight = Date.parse('2026-03-08T00:00:00-05:00');
    const next = Date.parse('2026-03-09T00:00:00-04:00');
    expect(next - midnight).toBe(23 * 60 * 60 * 1000);
    const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
    expect(weekDates(local.format(next)).slice(-2)).toEqual([local.format(midnight), '2026-03-09']);
    expect(weekMinutes([make('2026-03-08', 30), make('2026-03-09', 30)], local.format(next))).toBe(60);
  });
  it('floors the percentage and does not cap it', () => {
    expect(percentText(405, 600)).toBe('67%');
    expect(percentText(2, 600)).toBe('0%');
    expect(percentText(1200, 600)).toBe('200%');
    expect(percentText(999, 100)).toBe('999%');
    expect(percentText(1000, 100)).toBe('1,000%');
  });
  it.each([
    [0, 600, '0%', 0, 600, false],
    [45, 600, '7%', 7.5, 555, false],
    [180, 600, '30%', 30, 420, false],
    [200, 600, '33%', 200 / 6, 400, false],
    [450, 600, '75%', 75, 150, false],
    [599, 600, '99%', 59900 / 600, 1, false],
    [600, 600, '100%', 100, 0, true],
    [601, 600, '100%', 100, 0, true],
    [720, 600, '120%', 100, 0, true],
    [1, 10080, '0%', 100 / 10080, 10079, false],
    [10080, 1, '1,008,000%', 100, 0, true],
  ])('calculates %i studied minutes against a %i minute goal', (minutes, goal, percent, fill, remaining, reached) => {
    expect(goalProgress(minutes, goal)).toEqual({ percent, fill, remaining, reached });
  });
  it('MOB-09: uses the same grouped percentage in projections', () => {
    const sessions = weekDates(TODAY).slice(0, -1).map((date) => make(date, 1440));
    expect(projectWeek(sessions, 1, TODAY, { date: TODAY, minutes: 1440 })).toEqual({
      minutes: 10080, percent: '1,008,000%',
    });
  });
  it('formats durations and omits zero parts', () => {
    expect(formatDuration(225)).toBe('3 h 45 min');
    expect(formatDuration(120)).toBe('2 h');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(0)).toBe('0 min');
  });
  it('projects the new weekly total, with edits excluding the original id', () => {
    const sessions = [make(TODAY, 180, 'a')];
    expect(projectWeek(sessions, 600, TODAY, { date: TODAY, minutes: 45 })).toEqual({ minutes: 225, percent: '37%' });
    expect(projectWeek(sessions, 600, TODAY, { date: TODAY, minutes: 45 }, 'a')).toEqual({ minutes: 45, percent: '7%' });
  });
  it('shows no projection for dates outside the window', () => {
    expect(projectWeek([], 600, TODAY, { date: '2026-12-09', minutes: 45 })).toBeNull();
  });
  it.each([{ sessions: fullDay }, { sessions: splitDays }])('counts the edited session once on a full day (#%#)', ({ sessions }) => {
    expect(projectWeek(sessions, 600, TODAY, { date: TODAY, minutes: 440 }, sessions[1].id)).toEqual({
      minutes: 1440,
      percent: '240%',
    });
  });
  it('hides the preview when moving an edit from the first day of the week to the day before', () => {
    const original = make('2026-12-10', 45, 'a');
    const retained = make(TODAY, 60);
    const sessions = [original, retained];

    expect(projectWeek(sessions, 600, TODAY, { date: '2026-12-09', minutes: 45 }, original.id)).toBeNull();
    expect(weekMinutes(sessions, TODAY)).toBe(105);
    expect(weekMinutes([{ ...original, studyDate: '2026-12-09' }, retained], TODAY)).toBe(60);
  });
  it('counts the replacement once when moving an edit into the first day of the week', () => {
    const original = make('2026-12-09', 45, 'a');
    const sessions = [original, make(TODAY, 60)];

    expect(projectWeek(sessions, 600, TODAY, { date: '2026-12-10', minutes: 90 }, original.id)).toEqual({
      minutes: 150,
      percent: '25%',
    });
    expect(weekMinutes(sessions, TODAY)).toBe(60);
  });
});
