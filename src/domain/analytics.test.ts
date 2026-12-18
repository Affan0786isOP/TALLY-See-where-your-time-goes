import { analytics } from './analytics';
import { subjectSuggestions } from './entry';
import type { Session } from './session';
import { weekMinutes } from './week';

const TODAY = '2026-12-16';

function session(id: number, subject: string, values: Partial<Session> = {}): Session {
  return { id: String(id), createdAt: id, studyDate: TODAY, minutes: 30, confidence: 3, subject, ...values };
}

describe('analytics (5.4, 5.5)', () => {
  it('F5-01–04: aggregates one row per subject with seven dated slots and the same weekly total', () => {
    const sessions = [
      session(1, 'Maths', { studyDate: '2026-12-10' }),
      session(2, ' maths ', { studyDate: '2026-12-13', minutes: 10 }),
      session(3, 'MATHS', { studyDate: '2026-12-13', minutes: 20 }),
      session(4, 'Maths'),
      session(5, 'English', { studyDate: '2026-12-15', minutes: 60 }),
      session(6, 'Science', { studyDate: '2026-12-13' }),
      session(7, 'History', { studyDate: '2026-12-09', minutes: 90 }),
      session(8, 'Mathematics'),
      session(9, 'Physics', { studyDate: '2026-12-17', confidence: 1 }),
    ];
    const { rows, lowest } = analytics(sessions, TODAY);
    expect(rows).toEqual([
      { subject: 'Maths', minutes: 90, daily: [30, 0, 0, 30, 0, 0, 30] },
      { subject: 'English', minutes: 60, daily: [0, 0, 0, 0, 0, 60, 0] },
      { subject: 'Mathematics', minutes: 30, daily: [0, 0, 0, 0, 0, 0, 30] },
      { subject: 'Science', minutes: 30, daily: [0, 0, 0, 30, 0, 0, 0] },
    ]);
    expect(rows.reduce((sum, row) => sum + row.minutes, 0)).toBe(weekMinutes(sessions, TODAY));
    expect(lowest.map(({ subject }) => subject)).toEqual(['Mathematics', 'Maths', 'English', 'Science', 'History']);
    expect(analytics(sessions, '2026-12-17').rows[0]).toEqual({ subject: 'English', minutes: 60, daily: [0, 0, 0, 0, 60, 0, 0] });
  });

  it('F5-05, F5-17, F5-23: keeps eligible older confidence when the week is empty', () => {
    expect(analytics([], TODAY)).toEqual({ rows: [], lowest: [] });
    expect(analytics([session(1, 'Science', { studyDate: '2026-12-01', confidence: 1 })], TODAY)).toEqual({
      rows: [], lowest: [{ subject: 'Science', rating: 1, date: '2026-12-01' }],
    });
  });

  it('F5-16, F5-18: ranks individual lows first and distinguishes means that round to the same value', () => {
    const sessions = [
      session(1, 'Maths', { confidence: 1 }),
      ...Array.from({ length: 24 }, (_, index) => session(2 + index, 'Maths', { minutes: 1, confidence: 2 })),
      session(26, 'Science', { confidence: 1 }),
      ...Array.from({ length: 20 }, (_, index) => session(27 + index, 'Science', { minutes: 1, confidence: 2 })),
      session(47, 'English', { confidence: 2 }),
    ];
    expect(analytics(sessions, TODAY).lowest).toEqual([
      { subject: 'Science', rating: 1, date: TODAY },
      { subject: 'Maths', rating: 1, date: TODAY },
    ]);
  });

  it('F5-19 and F5-32: breaks equal means by the latest study date of the minimum', () => {
    const maths = session(1, 'Maths', { confidence: 1, studyDate: '2026-12-13' });
    const science = session(2, 'Science', { confidence: 1, studyDate: '2026-12-14' });
    const latestScienceLow = session(3, 'Science', { confidence: 1, studyDate: '2026-12-15' });
    const scienceScores = [science, latestScienceLow, session(4, 'Science', { confidence: 5 }), session(5, 'Science', { confidence: 5 })];
    const sessions = [maths, session(6, 'Maths', { confidence: 5 }), ...scienceScores];
    expect(analytics(sessions, TODAY).lowest).toEqual([
      { subject: 'Science', rating: 1, date: '2026-12-15' },
      { subject: 'Maths', rating: 1, date: '2026-12-13' },
    ]);
    expect(analytics(sessions.filter((entry) => entry !== latestScienceLow), TODAY).lowest[1]).toEqual({
      subject: 'Science', rating: 1, date: '2026-12-14',
    });
  });

  it('F5-20: breaks complete ties alphabetically, then by normalized code points', () => {
    const subjects = ['é', 'e\u0301', 'Biology', 'Art'];
    const sessions = subjects.map((subject, index) => session(index, subject));
    const order = ['Art', 'Biology', 'e\u0301', 'é'];
    expect(analytics(sessions, TODAY).rows.map(({ subject }) => subject)).toEqual(order);
    expect(analytics(sessions.toReversed(), TODAY).lowest.map(({ subject }) => subject)).toEqual(order);
    expect(subjectSuggestions(sessions)).toEqual(order);
  });

  it('F5-21–22 and F5-33: rebuilds confidence and shares chart labels with suggestions after a mutation', () => {
    const older = session(1, 'maths', { confidence: 2 });
    const latest = session(2, 'Maths', { studyDate: '2026-12-09', confidence: 1 });
    const english = session(3, 'English', { confidence: 3 });
    const sessions = [older, latest, english];
    expect(analytics(sessions, TODAY).rows[1]?.subject).toBe(subjectSuggestions(sessions)[1]);
    expect(analytics(sessions, TODAY).lowest[0]).toEqual({ subject: 'Maths', rating: 1, date: '2026-12-09' });
    expect(analytics([older, { ...latest, confidence: 4 }, english], TODAY).lowest[0]).toEqual({ subject: 'Maths', rating: 2, date: TODAY });
    expect(analytics([older, english], TODAY).lowest[0]).toEqual({ subject: 'maths', rating: 2, date: TODAY });
    expect(analytics([older, english], TODAY).rows[1]?.subject).toBe('maths');
  });
});
