import { filterExample } from '../../../tests/fixtures/filters';
import { historyH } from '../../../tests/fixtures/history';
import { NO_CRITERIA, RANGE_ERROR, filterSessions, isFiltered, rangeInvalid } from './filter';

const topics = (list: readonly { topic?: string }[]) => list.map((s) => s.topic);
const pick = (c: Partial<typeof NO_CRITERIA>, query = '', from = historyH) =>
  filterSessions(from, { ...NO_CRITERIA, ...c }, query);

describe('filterSessions', () => {
  it('F4-01: a subject keeps only that subject', () => {
    expect(topics(pick({ subject: 'Maths' }))).toEqual(['Algebra', 'Geometry', 'Algebra']);
  });

  it('F4-02: the date range includes both boundary days', () => {
    expect(topics(pick({ from: '2026-12-13', to: '2026-12-15' }))).toEqual(['Geometry', 'Motion']);
  });

  it('an open boundary adds no restriction on that side', () => {
    expect(pick({ from: '2026-12-15' })).toHaveLength(2);
    expect(pick({ to: '2026-12-13' })).toHaveLength(2);
  });

  it('F4-03/09/10: search ignores case and surrounding spaces', () => {
    for (const q of ['algebra', 'ALGEBRA', '  algebra  ']) expect(topics(pick({}, q))).toEqual(['Algebra', 'Algebra']);
  });

  it('F4-04: subject, range and search combine', () => {
    const r = pick({ subject: 'Maths', from: '2026-12-10', to: '2026-12-16' }, 'Algebra');
    expect(r.map((s) => [s.studyDate, s.minutes])).toEqual([['2026-12-16', 60]]);
  });

  it('F4-07/12: a search with no hit returns nothing without touching the input list', () => {
    expect(pick({}, 'Biology')).toEqual([]);
    expect(historyH).toHaveLength(4);
  });

  it('F4-11: whitespace-only search restricts nothing', () => {
    expect(pick({}, '   ')).toHaveLength(4);
  });

  it('searches the subject as well as the topic', () => {
    expect(topics(pick({}, 'scien'))).toEqual(['Motion']);
  });

  it('matches the subject regardless of case', () => {
    expect(pick({ subject: 'maths' })).toHaveLength(3);
  });

  it('4.5: Maths for 16–17 Dec in the five-record example is Algebra 45 and Geometry 25 = 70 min', () => {
    const r = pick({ subject: 'Maths', from: '2026-12-16', to: '2026-12-17' }, '', filterExample);
    expect(r.map((s) => [s.topic, s.minutes])).toEqual([['Algebra', 45], ['Geometry', 25]]);
  });
});

describe('range and activity helpers', () => {
  it('flags only a start date after the end date', () => {
    expect(rangeInvalid({ ...NO_CRITERIA, from: '2026-12-16', to: '2026-12-13' })).toBe(true);
    expect(rangeInvalid({ ...NO_CRITERIA, from: '2026-12-16', to: '2026-12-16' })).toBe(false);
    expect(rangeInvalid({ ...NO_CRITERIA, from: '2026-12-16' })).toBe(false);
    expect(RANGE_ERROR).toBe('Start date must be on or before end date.');
  });

  it('reports whether any restriction is set; spaces alone are none', () => {
    expect(isFiltered(NO_CRITERIA, '   ')).toBe(false);
    expect(isFiltered(NO_CRITERIA, 'a')).toBe(true);
    expect(isFiltered({ ...NO_CRITERIA, to: '2026-12-16' }, '')).toBe(true);
    expect(isFiltered({ ...NO_CRITERIA, subject: 'Maths' }, '')).toBe(true);
  });
});
