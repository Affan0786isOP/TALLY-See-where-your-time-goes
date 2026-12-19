import { describe, expect, it } from 'vitest';
import { activityLevel, dailyStudyActivity } from './dailyStudyActivity';
import { compareStudyPeriods } from './periodComparison';
import type { Session } from './session';

function row(studyDate: string, minutes: number): Session {
  return { studyDate, minutes, id: crypto.randomUUID(), subject: 'Fictional study', confidence: 4, createdAt: 1 };
}
const confirmed = (sessions: readonly Session[]) => ({ kind: 'confirmed-sessions' as const, sessions });

describe('verified daily study activity', () => {
  it('matches the comparison windows and sums separate rows on the same date', () => {
    const source = confirmed([
      row('2026-12-05', 999), row('2026-12-06', 10), row('2026-12-12', 20),
      row('2026-12-13', 30), row('2026-12-19', 40), row('2026-12-19', 20), row('2026-12-20', 999),
    ]);
    const days = dailyStudyActivity(source, '2026-12-19')!;
    expect(days.hasLogs).toBe(true);
    expect(days.previous.map(day => day.minutes)).toEqual([10, 0, 0, 0, 0, 0, 20]);
    expect(days.last.map(day => day.minutes)).toEqual([30, 0, 0, 0, 0, 0, 60]);
    expect(days.previous).toHaveLength(7);
    expect(days.last).toHaveLength(7);
    expect(compareStudyPeriods(source, '2026-12-19')).toMatchObject({
      previous: { minutes: days.previous.reduce((sum, day) => sum + day.minutes, 0) },
      current: { minutes: days.last.reduce((sum, day) => sum + day.minutes, 0) },
    });
  });

  it('reflects saved moves and removals by study date, not creation timestamp', () => {
    const original = row('2026-12-13', 30);
    const other = row('2026-12-19', 20);
    const activity = (sessions: Session[]) => dailyStudyActivity(confirmed(sessions), '2026-12-19')!;
    expect(activity([original, other]).last[0]).toEqual({ date: '2026-12-13', minutes: 30 });
    const moved = { ...original, studyDate: '2026-12-12', createdAt: Date.UTC(2027, 0, 1), minutes: 90 };
    expect(activity([moved, other]).previous[6]).toEqual({ date: '2026-12-12', minutes: 90 });
    expect(activity([moved, other]).last[0]?.minutes).toBe(0);
    expect(activity([other]).previous[6]?.minutes).toBe(0);
  });

  it('distinguishes known-empty from unavailable and invalid local dates', () => {
    expect(dailyStudyActivity(confirmed([]), '2026-12-19')?.hasLogs).toBe(false);
    expect(dailyStudyActivity(confirmed([row('2026-12-20', 60)]), '2026-12-19')?.hasLogs).toBe(false);
    expect(dailyStudyActivity({ kind: 'unavailable' }, '2026-12-19')).toBeNull();
    expect(dailyStudyActivity(confirmed([]), '2026-02-29')).toBeNull();
  });

  it.each([
    ['2028-03-06', '2028-02-22', '2028-02-29'],
    ['2027-01-03', '2026-12-21', '2026-12-28'],
    ['2026-03-12', '2026-02-27', '2026-03-06'],
    ['2026-11-05', '2026-10-23', '2026-10-30'],
  ])('keeps 14 distinct local dates through %s', (today, oldest, split) => {
    const result = dailyStudyActivity(confirmed([row(split, 120)]), today)!;
    const dates = [...result.previous, ...result.last];
    expect(new Set(dates.map(day => day.date)).size).toBe(14);
    expect(dates[0]?.date).toBe(oldest);
    expect(result.last[0]).toEqual({ date: split, minutes: 120 });
    expect(dates.at(-1)?.date).toBe(today);
  });

  it('uses fixed levels without borrowing the maximum from another date', () => {
    expect([0, 1, 29, 30, 59, 60, 119, 120, 1440].map(activityLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});
