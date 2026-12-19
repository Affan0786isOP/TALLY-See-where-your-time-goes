import { describe, expect, it } from 'vitest';
import type { Session } from './session';
import { activityCalendar, confidenceHistory, forecastStudyGoal, studyReport } from './studyReports';

let seq = 0;
const session = (studyDate: string, subject: string, minutes: number, confidence = 3): Session => ({
  id: `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
  studyDate, createdAt: seq, subject, minutes, confidence,
});

describe('studyReport', () => {
  it('compares the last 7 days with the 7 before, inclusive of today', () => {
    const report = studyReport([
      session('2026-12-19', 'Maths', 60, 4), session('2026-12-13', 'maths', 30, 2),
      session('2026-12-12', 'Maths', 45), session('2026-12-06', 'Physics', 15),
      session('2026-12-05', 'Maths', 999),
    ], '2026-12-19', 'weekly');
    expect(report.current).toMatchObject({ from: '2026-12-13', through: '2026-12-19', minutes: 90, count: 2, studyDays: 2, confidence: 3 });
    expect(report.previous).toMatchObject({ from: '2026-12-06', through: '2026-12-12', minutes: 60, count: 2 });
    expect(report.fullMonth).toBeNull();
    expect(report.subjectRows.map(row => [row.subject, row.current, row.previous])).toEqual([['Maths', 90, 45], ['Physics', null, 15]]);
  });

  it('matches monthly spans by elapsed days and clamps to short months', () => {
    const sessions = [session('2026-03-02', 'A', 10), session('2026-02-28', 'A', 20), session('2026-02-01', 'A', 5)];
    const mid = studyReport(sessions, '2026-03-15', 'monthly');
    expect(mid.current).toMatchObject({ from: '2026-03-01', through: '2026-03-15', minutes: 10 });
    expect(mid.previous).toMatchObject({ from: '2026-02-01', through: '2026-02-15', minutes: 5 });
    expect(mid.fullMonth).toMatchObject({ from: '2026-02-01', through: '2026-02-28', minutes: 25 });
    const end = studyReport(sessions, '2026-03-31', 'monthly');
    expect(end.previous).toMatchObject({ from: '2026-02-01', through: '2026-02-28', minutes: 25 });
  });

  it('reports empty periods without ratings', () => {
    const report = studyReport([], '2026-12-19', 'monthly');
    expect(report.current).toMatchObject({ minutes: 0, count: 0, confidence: null });
    expect(report.subjectRows).toEqual([]);
  });

  it('compares elapsed weekdays across New Year and excludes later dates in either week', () => {
    const report = studyReport([
      session('2026-12-21', 'Maths', 20), session('2026-12-25', 'Maths', 15),
      session('2026-12-26', 'Art', 90), session('2026-12-28', 'Physics', 25),
      session('2027-01-01', 'Maths', 30), session('2027-01-02', 'Physics', 60),
    ], '2027-01-01', 'weekly', 'monday');
    expect(report.current).toMatchObject({ from: '2026-12-28', through: '2027-01-01', minutes: 55, count: 2 });
    expect(report.previous).toMatchObject({ from: '2026-12-21', through: '2026-12-25', minutes: 35, count: 2 });
    expect(report.subjectRows).toEqual([
      { key: 'maths', subject: 'Maths', current: 30, previous: 35 },
      { key: 'physics', subject: 'Physics', current: 25, previous: null },
    ]);
  });

  it('uses the edited session date and subject across leap-day monthly boundaries', () => {
    const original = session('2024-02-29', 'Maths', 30, 4);
    const deleted = session('2024-03-01', 'Art', 60, 2);
    const before = studyReport([original, deleted], '2024-03-01', 'monthly');
    expect(before.previous).toMatchObject({ through: '2024-02-01', minutes: 0 });
    expect(before.fullMonth).toMatchObject({ through: '2024-02-29', minutes: 30 });

    const edited = { ...original, studyDate: '2024-03-01', subject: 'Physics', minutes: 45, confidence: 5 };
    const after = studyReport([edited], '2024-03-01', 'monthly');
    expect(after.current).toMatchObject({ minutes: 45, count: 1, confidence: 5 });
    expect(after.fullMonth).toMatchObject({ minutes: 0, count: 0 });
    expect(after.subjectRows).toEqual([{ key: 'physics', subject: 'Physics', current: 45, previous: null }]);
  });
});

describe('confidenceHistory', () => {
  it('returns six rolling weeks with overall and per-subject means', () => {
    const { weeks, subjects } = confidenceHistory([
      session('2026-12-19', 'Maths', 30, 5), session('2026-12-18', 'Physics', 30, 1),
      session('2026-11-10', 'Maths', 30, 2), session('2026-10-01', 'Maths', 30, 5),
    ], '2026-12-19');
    expect(weeks).toHaveLength(6);
    expect(weeks[5]).toMatchObject({ from: '2026-12-13', through: '2026-12-19', mean: 3, count: 2 });
    expect(weeks[5]!.subjects.get('maths')).toMatchObject({ confidence: 5, count: 1 });
    expect(weeks[0]!.from).toBe('2026-11-08');
    expect(weeks[0]!.mean).toBe(2);
    expect(weeks[1]!.mean).toBeNull();
    expect(subjects.map(item => item.label)).toEqual(['Maths', 'Physics']);
  });

  it('recomputes per-session ratings after edits and deletions and preserves empty weeks', () => {
    const moved = session('2026-12-26', 'Maths', 10, 1);
    const retained = session('2027-01-01', 'Physics', 120, 3);
    const deleted = session('2027-01-01', 'Art', 30, 1);
    const future = session('2027-01-02', 'Music', 60, 1);
    const before = confidenceHistory([moved, retained, deleted, future], '2027-01-01');
    expect(before.weeks[5]).toMatchObject({ mean: 5 / 3, count: 3 });

    const edited = { ...moved, studyDate: '2026-12-25', subject: 'maths', confidence: 5 };
    const after = confidenceHistory([edited, retained, future], '2027-01-01');
    expect(after.weeks[4]).toMatchObject({ through: '2026-12-25', mean: 5, count: 1 });
    expect(after.weeks[4]!.subjects.get('maths')).toMatchObject({ confidence: 5, count: 1 });
    expect(after.weeks[5]).toMatchObject({ from: '2026-12-26', mean: 3, count: 1 });
    expect(after.weeks[5]!.subjects.has('maths')).toBe(false);
    expect(after.weeks[3]).toMatchObject({ mean: null, count: 0 });
    expect(after.subjects.map(({ key }) => key)).toEqual(['maths', 'physics']);
  });
});

describe('activityCalendar', () => {
  it('lists 84 days ending today and sums minutes per date', () => {
    const days = activityCalendar([session('2026-12-19', 'A', 20), session('2026-12-19', 'B', 40), session('2026-09-26', 'A', 5), session('2026-09-25', 'A', 99)], '2026-12-19');
    expect(days).toHaveLength(84);
    expect(days[0]).toEqual({ date: '2026-09-27', minutes: 0 });
    expect(days[83]).toEqual({ date: '2026-12-19', minutes: 60 });
    expect(days.reduce((sum, day) => sum + day.minutes, 0)).toBe(60);
  });
});

describe('forecastStudyGoal', () => {
  it('projects the average pace and ages old sessions out of the window', () => {
    const forecast = forecastStudyGoal([session('2026-12-13', 'A', 140), session('2026-12-19', 'A', 70)], '2026-12-19', 420);
    expect(forecast).toMatchObject({ currentMinutes: 210, loggedDays: 2, pace: 30 });
    expect(forecast.days).toHaveLength(7);
    // Dec 20: the 13th drops out (70 left) plus 210/7 projected.
    expect(forecast.days[0]).toMatchObject({ date: '2026-12-20', minutes: 100 });
  });

  it('simulates a planned daily pace without touching the baseline', () => {
    const sessions = [session('2026-12-19', 'A', 70)];
    const plan = forecastStudyGoal(sessions, '2026-12-19', 300, 60);
    expect(plan.days[2]).toMatchObject({ date: '2026-12-22', minutes: 70 + 180, percent: '83%', reached: false });
    expect(forecastStudyGoal(sessions, '2026-12-19', 300).days[2]!.minutes).toBe(70 + 30);
  });

  it('handles an empty week', () => {
    expect(forecastStudyGoal([], '2026-12-19', 300)).toMatchObject({ currentMinutes: 0, loggedDays: 0, pace: 0 });
  });

  it('uses the latest History to project across New Year and rounds only the projected total', () => {
    const moved = session('2026-12-25', 'Maths', 5);
    const retained = session('2026-12-31', 'Maths', 8);
    const future = session('2027-01-01', 'Physics', 90);
    const before = forecastStudyGoal([moved, retained, future], '2026-12-31', 15);
    expect(before).toMatchObject({ currentMinutes: 13, loggedDays: 2, pace: 13 / 7 });
    expect(before.days[0]).toMatchObject({ date: '2027-01-01', minutes: 9 });

    const edited = { ...moved, studyDate: '2026-12-26', minutes: 7 };
    const after = forecastStudyGoal([edited, retained, future], '2026-12-31', 15);
    expect(after.days[0]).toMatchObject({ date: '2027-01-01', minutes: 17, reached: true });
    expect(after.days[1]).toMatchObject({ date: '2027-01-02', minutes: 12, reached: false });
    expect(after.days[6]).toMatchObject({ date: '2027-01-07', minutes: 15, percent: '100%', reached: true });
  });

  it.each([-1, 0.5, 1441, NaN, Infinity])('uses the baseline when planned daily minutes are invalid (%s)', planned => {
    const sessions = [session('2026-12-19', 'Maths', 70)];
    expect(forecastStudyGoal(sessions, '2026-12-19', 300, planned))
      .toEqual(forecastStudyGoal(sessions, '2026-12-19', 300));
  });

  it('accepts zero planned minutes and lets all saved time age out', () => {
    const plan = forecastStudyGoal([session('2026-12-19', 'Maths', 70)], '2026-12-19', 300, 0);
    expect(plan).toMatchObject({ currentMinutes: 70, pace: 0 });
    expect(plan.days[6]).toMatchObject({ minutes: 0, percent: '0%', reached: false });
  });
});
