import type { Session } from '../../domain/session';
import { groupByDay } from './group';

let n = 0;
const make = (over: Partial<Session> = {}): Session => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  studyDate: '2026-12-16', createdAt: 1, subject: 'Maths', minutes: 45, confidence: 3, ...over,
});

describe('groupByDay', () => {
  it('F2-01: orders days newest first regardless of storage order', () => {
    const groups = groupByDay([
      make({ studyDate: '2026-12-10' }), make({ studyDate: '2026-12-16' }), make({ studyDate: '2026-12-13' }),
    ]);
    expect(groups.map((g) => g.date)).toEqual(['2026-12-16', '2026-12-13', '2026-12-10']);
  });

  it('F2-02: newest creation instant first within a day', () => {
    const early = make({ subject: 'Maths', createdAt: Date.parse('2026-12-16T09:00:00+05:30') });
    const late = make({ subject: 'Science', createdAt: Date.parse('2026-12-16T11:00:00+05:30') });
    expect(groupByDay([early, late])[0]!.sessions.map((s) => s.subject)).toEqual(['Science', 'Maths']);
  });

  it('F2-03: exact ties fall back to ascending ID in every input order', () => {
    const a = make({ id: '00000000-0000-4000-8000-00000000000a', createdAt: 5 });
    const b = make({ id: '00000000-0000-4000-8000-00000000000b', createdAt: 5 });
    for (const input of [[a, b], [b, a]]) {
      expect(groupByDay(input)[0]!.sessions.map((s) => s.id)).toEqual([a.id, b.id]);
    }
  });

  it('subtotals the minutes of each day and does not mutate the input', () => {
    const input = [make({ minutes: 30 }), make({ minutes: 45 }), make({ studyDate: '2026-12-15', minutes: 60 })];
    const copy = [...input];
    expect(groupByDay(input).map((g) => g.minutes)).toEqual([75, 60]);
    expect(input).toEqual(copy);
  });

  it('returns no groups for no sessions', () => {
    expect(groupByDay([])).toEqual([]);
  });
});
