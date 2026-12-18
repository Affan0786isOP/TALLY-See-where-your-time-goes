import { describe, expect, it } from 'vitest';
import type { Session } from './session';
import { computeStreak, weekStrip } from './streak';

const on = (...days: number[]): Session[] =>
  days.map((d, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    studyDate: `2026-12-${String(d).padStart(2, '0')}`,
    createdAt: i,
    subject: 'Maths',
    minutes: 30,
    confidence: 3,
  }));

const TODAY = '2026-12-16';

describe('computeStreak (5.9 B3, 1.5 B3-01–10)', () => {
  it.each([
    ['B3-01 14,15,16', [14, 15, 16], TODAY, 3, 3],
    ['B3-02 13,14,15 studied through yesterday', [13, 14, 15], TODAY, 3, 3],
    ['B3-03 12,13,15 ends with a gap', [12, 13, 15], TODAY, 1, 2],
    ['B3-04 12,13,14,16 after a gap', [12, 13, 14, 16], TODAY, 1, 3],
    ['B3-05 three sessions on one day', [16, 16, 16], TODAY, 1, 1],
    ['B3-06 adding 15 joins 14 and 16', [14, 15, 16], TODAY, 3, 3],
    ['B3-07 deleting 15 splits the run', [14, 16], TODAY, 1, 1],
    ['B3-08 moving 15 to 12', [12, 14, 16], TODAY, 1, 1],
    ['B3-09 14 only is a missed whole day', [14], TODAY, 0, 1],
    ['B3-10 no sessions', [], TODAY, 0, 0],
    ['same run seen a day later is no longer current', [13, 14, 15], '2026-12-17', 0, 3],
    ['gap fill 15 joins 12,13,14,16', [12, 13, 14, 15, 16], TODAY, 5, 5],
    ['ten consecutive days', [7, 8, 9, 10, 11, 12, 13, 14, 15, 16], TODAY, 10, 10],
  ])('%s', (_name, days, today, current, longest) => {
    expect(computeStreak(on(...days), today)).toEqual({ current, longest });
  });

  it('is independent of input order and spans month ends', () => {
    const sessions: Session[] = [
      ...on(1),
      { ...on(1)[0]!, id: '00000000-0000-4000-8000-0000000000aa', studyDate: '2026-11-30' },
    ];
    expect(computeStreak(sessions, '2026-12-01')).toEqual({ current: 2, longest: 2 });
  });

  it('ignores sessions dated after today (clock moved back)', () => {
    expect(computeStreak(on(17, 18), TODAY)).toEqual({ current: 0, longest: 0 });
  });
});

describe('weekStrip', () => {
  it('marks the seven rolling dates that hold a session', () => {
    const strip = weekStrip(on(10, 14, 16, 1), TODAY);
    expect(strip.map((d) => d.date)).toEqual([
      '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16',
    ]);
    expect(strip.map((d) => d.studied)).toEqual([true, false, false, false, true, false, true]);
  });
});
