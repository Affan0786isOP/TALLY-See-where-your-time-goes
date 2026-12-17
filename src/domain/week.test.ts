import { fullDay, splitDays } from '../../tests/fixtures/corrections';
import { addDays, formatDateLong, toDateKey } from './calendar';
import { formatDuration, percentText, projectWeek, weekMinutes } from './week';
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
  it('floors the percentage and does not cap it', () => {
    expect(percentText(405, 600)).toBe('67%');
    expect(percentText(2, 600)).toBe('0%');
    expect(percentText(1200, 600)).toBe('200%');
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
