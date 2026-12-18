import { fourDue, overnight } from '../../tests/fixtures/reminders';
import type { Session } from './session';
import { dueSentence, dueSubjects, goalFeedback } from './reminders';

const TODAY = '2026-12-16';
const s = (over: Partial<Session>): Session => ({
  id: crypto.randomUUID(), studyDate: TODAY, createdAt: 1, subject: 'Science', minutes: 30, confidence: 3, ...over,
});
const gaps = (sessions: Session[], today = TODAY) => dueSubjects(sessions, today).map(d => [d.subject, d.days]);

describe('dueSubjects (5.6)', () => {
  it('F6-01/02/03: due from three whole days, not at two', () => {
    expect(gaps([s({ studyDate: '2026-12-14' })])).toEqual([]);
    expect(gaps([s({ studyDate: '2026-12-13' })])).toEqual([['Science', 3]]);
    expect(gaps([s({ studyDate: '2026-12-12' })])).toEqual([['Science', 4]]);
  });

  it('F6-11: four subjects sorted by longest gap first', () => {
    expect(gaps(fourDue)).toEqual([['Maths', 6], ['English', 5], ['Science', 4], ['Art', 3]]);
  });

  it('uses the latest date per subject and ignores earlier sessions (F6-05/06/07)', () => {
    expect(gaps([s({ studyDate: '2026-12-13' }), s({ studyDate: '2026-12-16' })])).toEqual([]);
    expect(gaps([s({ studyDate: '2026-12-13' })])).toEqual([['Science', 3]]);
    expect(gaps([s({ studyDate: '2026-12-12' }), s({ studyDate: '2026-12-13' })])).toEqual([['Science', 3]]);
  });

  it('F6-09: a subject that was never logged is never due', () => {
    expect(dueSubjects([], TODAY)).toEqual([]);
  });

  it('ignores future-dated sessions', () => {
    expect(gaps([s({ studyDate: '2026-12-20' })])).toEqual([]);
    expect(gaps([s({ studyDate: '2026-12-10' }), s({ studyDate: '2026-12-20' })])).toEqual([['Science', 6]]);
  });

  it('merges subjects that normalize to the same key and shows the latest label', () => {
    const due = dueSubjects([
      s({ subject: ' SCIENCE ', studyDate: '2026-12-10', createdAt: 1 }),
      s({ subject: 'Science', studyDate: '2026-12-13', createdAt: 2 }),
    ], TODAY);
    expect(due).toHaveLength(1);
    expect(due[0]).toMatchObject({ subject: 'Science', date: '2026-12-13', days: 3, key: 'science' });
  });

  it('breaks equal gaps alphabetically', () => {
    expect(gaps([s({ subject: 'Maths', studyDate: '2026-12-12' }), s({ subject: 'Art', studyDate: '2026-12-12' })]))
      .toEqual([['Art', 4], ['Maths', 4]]);
  });

  it('counts calendar days across month, year and leap boundaries', () => {
    expect(gaps([s({ studyDate: '2026-12-29' })], '2027-01-01')).toEqual([['Science', 3]]);
    expect(gaps([s({ studyDate: '2028-02-27' })], '2028-03-01')).toEqual([['Science', 3]]);
  });

  it('DT-05 overnight: Maths 6 days, then Maths 7 and Science 3 after midnight', () => {
    expect(gaps(overnight)).toEqual([['Maths', 6]]);
    expect(gaps(overnight, '2026-12-17')).toEqual([['Maths', 7], ['Science', 3]]);
  });

  it('writes the 5.6 sentence with the display name literally (SEC-03)', () => {
    const [due] = dueSubjects([s({ subject: '<b>Maths</b>', studyDate: '2026-12-13' })], TODAY);
    expect(dueSentence(due!)).toBe("You haven't studied <b>Maths</b> for 3 days. Time to revise it!");
  });
});

describe('goalFeedback (5.8)', () => {
  it.each([
    [180, 600, "You're 7 hours short of this week's target."],
    [540, 600, "You're 1 hour short of this week's target."],
    [599, 600, "You're 1 minute short of this week's target."],
    [555, 600, "You're 45 minutes short of this week's target."],
    [0, 600, "You're 10 hours short of this week's target."],
    [45, 600, "You're 9 h 15 min short of this week's target."],
    [210, 600, "You're 6 h 30 min short of this week's target."],
    [450, 600, "You're 2 h 30 min short of this week's target."],
  ])('shortfall %i of %i', (studied, goal, text) => {
    expect(goalFeedback(studied, goal)).toEqual({ reached: false, text });
  });

  it.each([
    [600, 600, 'Weekly goal reached!'],
    [630, 600, 'Weekly goal reached! 30 min over'],
    [660, 600, 'Weekly goal reached! 1 hour over'],
    [720, 600, 'Weekly goal reached! 2 hours over'],
    [690, 600, 'Weekly goal reached! 1 h 30 min over'],
    [601, 600, 'Weekly goal reached! 1 min over'],
  ])('completion %i of %i', (studied, goal, text) => {
    expect(goalFeedback(studied, goal)).toEqual({ reached: true, text });
  });
});
