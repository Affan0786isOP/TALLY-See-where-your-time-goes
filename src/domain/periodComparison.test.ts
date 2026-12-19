import { describe, expect, it } from 'vitest';
import { compareStudyPeriods } from './periodComparison';
import type { Session } from './session';
import { weekMinutes } from './week';

function rows(entries: readonly (readonly [string, number])[]): Session[] {
  return entries.map(([studyDate, minutes], index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    studyDate, minutes, subject: 'Fictional study', confidence: 4, createdAt: index + 1,
  }));
}
const compare = (today: string, entries: readonly (readonly [string, number])[]) =>
  compareStudyPeriods({ kind: 'confirmed-sessions', sessions: rows(entries) }, today);
const totals = (from: string, through: string, minutes: number, sessionCount: number) => ({ from, through, minutes, sessionCount });

const fixture = [
  ['2026-12-05', 9], ['2026-12-06', 10], ['2026-12-12', 20],
  ['2026-12-13', 30], ['2026-12-19', 60], ['2026-12-20', 120],
] as const;

describe('adjacent study windows', () => {
  it('matches the documented inclusive December cutoffs and excludes older/future logs', () => {
    expect(compare('2026-12-19', fixture)).toEqual({
      kind: 'ready',
      current: totals('2026-12-13', '2026-12-19', 90, 2),
      previous: totals('2026-12-06', '2026-12-12', 30, 2),
      change: { direction: 'more', minutes: 60 },
    });
    expect(compare('2026-12-20', fixture)).toEqual({
      kind: 'ready',
      current: totals('2026-12-14', '2026-12-20', 180, 2),
      previous: totals('2026-12-07', '2026-12-13', 50, 2),
      change: { direction: 'more', minutes: 130 },
    });
    expect(weekMinutes(rows(fixture), '2026-12-19')).toBe(90);
    expect(weekMinutes(rows(fixture), '2026-12-12')).toBe(30);
  });

  it('keeps verified empty and unavailable distinct and never compares with an empty period', () => {
    expect(compare('2026-12-19', [])).toEqual({
      kind: 'ready',
      current: totals('2026-12-13', '2026-12-19', 0, 0),
      previous: totals('2026-12-06', '2026-12-12', 0, 0),
      change: null,
    });
    const expected = { kind: 'ready', change: null };
    expect(compare('2026-12-19', [['2026-12-19', 1]])).toMatchObject(expected);
    expect(compare('2026-12-19', [['2026-12-06', 1]])).toMatchObject(expected);
    expect(compare('2026-12-19', [['2026-12-20', 1], ['2026-12-05', 2]]))
      .toMatchObject({ ...expected, current: { minutes: 0, sessionCount: 0 }, previous: { minutes: 0, sessionCount: 0 } });

    expect(compareStudyPeriods({ kind: 'unavailable' }, '2026-12-19')).toEqual({
      kind: 'unavailable',
      current: { from: '2026-12-13', through: '2026-12-19' },
      previous: { from: '2026-12-06', through: '2026-12-12' },
    });
  });

  it('counts distinct sessions sharing one study date and reports equal duration without percentages', () => {
    expect(compare('2026-12-19', [['2026-12-19', 15], ['2026-12-19', 15], ['2026-12-12', 30]])).toEqual({
      kind: 'ready',
      current: totals('2026-12-13', '2026-12-19', 30, 2),
      previous: totals('2026-12-06', '2026-12-12', 30, 1),
      change: { direction: 'same', minutes: 0 },
    });
  });

  it('responds to date corrections and deletions, and never uses creation time for membership', () => {
    const saved = rows([['2026-12-13', 30], ['2026-12-19', 40], ['2026-12-12', 60]]);
    const recalc = (sessions: readonly Session[]) => compareStudyPeriods({ kind: 'confirmed-sessions', sessions }, '2026-12-19');
    expect(recalc(saved)).toMatchObject({ change: { direction: 'more', minutes: 10 } });
    const corrected = saved.map((row, i) => i === 0 ? { ...row, studyDate: '2026-12-12' } : row);
    expect(recalc(corrected)).toMatchObject({
      current: { minutes: 40, sessionCount: 1 },
      previous: { minutes: 90, sessionCount: 2 },
      change: { direction: 'less', minutes: 50 },
    });
    expect(recalc(corrected.filter(row => row.studyDate !== '2026-12-12'))).toMatchObject({ change: null });
    expect(saved[0]!.studyDate).toBe('2026-12-13');
  });

  it('includes leap day and keeps adjacent windows separate across February and March', () => {
    expect(compare('2028-03-06', [['2028-02-27', 4], ['2028-02-28', 8], ['2028-02-29', 16], ['2028-03-06', 32]])).toEqual({
      kind: 'ready',
      current: totals('2028-02-29', '2028-03-06', 48, 2),
      previous: totals('2028-02-22', '2028-02-28', 12, 2),
      change: { direction: 'more', minutes: 36 },
    });
  });

  it('keeps adjacent windows separate across the new year', () => {
    expect(compare('2027-01-03', [['2026-12-20', 8], ['2026-12-21', 4], ['2026-12-27', 12], ['2026-12-28', 16], ['2027-01-01', 8]])).toEqual({
      kind: 'ready',
      current: totals('2026-12-28', '2027-01-03', 24, 2),
      previous: totals('2026-12-21', '2026-12-27', 16, 2),
      change: { direction: 'more', minutes: 8 },
    });
  });

  it.each([
    { today: '2026-03-12', transition: '2026-03-08', from: '2026-03-06', priorFrom: '2026-02-27', priorEnd: '2026-03-05' },
    { today: '2026-11-05', transition: '2026-11-01', from: '2026-10-30', priorFrom: '2026-10-23', priorEnd: '2026-10-29' },
  ])('uses local date keys around $transition without adding or dropping hours/dates', ({ today, transition, from, priorFrom, priorEnd }) => {
    expect(compare(today, [[priorFrom, 1], [priorEnd, 2], [from, 4], [transition, 8], [today, 16]])).toEqual({
      kind: 'ready',
      current: totals(from, today, 28, 3),
      previous: totals(priorFrom, priorEnd, 3, 2),
      change: { direction: 'more', minutes: 25 },
    });
  });

  it.each(['', '2026-02-29', '2026-6-01', '2026-12-19T00:00:00Z'])('rejects a non-date-key anchor %j', (today) => {
    expect(compare(today, fixture)).toEqual({ kind: 'invalid-date' });
  });
});
