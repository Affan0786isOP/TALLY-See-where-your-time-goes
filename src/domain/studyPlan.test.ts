import { describe, expect, it } from 'vitest';
import type { Exam } from './exam';
import type { Session } from './session';
import {
  EMPTY_STUDY_PLAN, examPreparation, isStudyPlan, revisionSchedule, subjectGoalProgress,
  timetableOccurrences, type StudyPlan,
} from './studyPlan';

const TODAY = '2026-12-19'; // Saturday
const row = (studyDate: string, subject: string, minutes = 30, confidence = 4): Session =>
  ({ id: crypto.randomUUID(), studyDate, createdAt: 1, subject, minutes, confidence });
const plan = (over: Partial<StudyPlan> = {}): StudyPlan => ({ ...EMPTY_STUDY_PLAN, ...over });
const EXAM_ID = '11111111-1111-4111-8111-111111111111';
const exam: Exam = { id: EXAM_ID, name: 'Mock paper', subject: 'Physics', examDate: '2026-12-29' };

describe('isStudyPlan', () => {
  it('accepts the empty plan and a full valid plan', () => {
    expect(isStudyPlan(EMPTY_STUDY_PLAN)).toBe(true);
    expect(isStudyPlan(plan({
      subjectGoals: [{ subject: 'Physics', minutes: 300 }],
      examTargets: [{ examId: EXAM_ID, minutes: 600, from: TODAY }],
      timetable: [{ subject: 'Physics', weekday: 0, minutes: 45, from: TODAY }],
      timetableOverrides: [{ subject: 'Physics', date: '2026-12-20', moveTo: '2026-12-21' }],
      reviewDates: [{ subject: 'Physics', date: '2026-12-25' }],
    }))).toBe(true);
  });

  it.each([
    ['extra key', { ...EMPTY_STUDY_PLAN, extra: [] }],
    ['non-object', null],
    ['zero-minute goal', plan({ subjectGoals: [{ subject: 'Physics', minutes: 0 }] })],
    ['untrimmed subject', plan({ subjectGoals: [{ subject: ' Physics', minutes: 5 }] })],
    ['case-duplicate goals', plan({ subjectGoals: [{ subject: 'Physics', minutes: 5 }, { subject: 'physics', minutes: 6 }] })],
    ['bad exam id', plan({ examTargets: [{ examId: 'x', minutes: 5, from: TODAY }] })],
    ['weekday 7', plan({ timetable: [{ subject: 'Physics', weekday: 7, minutes: 5, from: TODAY }] })],
    ['impossible date', plan({ reviewDates: [{ subject: 'Physics', date: '2026-02-30' }] })],
    ['move to same day', plan({ timetableOverrides: [{ subject: 'Physics', date: TODAY, moveTo: TODAY }] })],
  ])('rejects %s', (_name, value) => expect(isStudyPlan(value)).toBe(false));
});

describe('subjectGoalProgress', () => {
  it('sums the rolling week case-insensitively and ignores older sessions', () => {
    const goals = subjectGoalProgress(plan({ subjectGoals: [{ subject: 'Physics', minutes: 120 }] }),
      [row(TODAY, 'physics', 40), row('2026-12-13', 'Physics', 20), row('2026-12-12', 'Physics', 99)], TODAY);
    expect(goals).toEqual([{ subject: 'Physics', minutes: 120, studied: 60 }]);
  });
});

describe('examPreparation', () => {
  const target = { examId: EXAM_ID, minutes: 300, from: '2026-12-15' };
  it('counts only matching sessions from the start date before the exam and paces the remainder', () => {
    const result = examPreparation(exam, target, [
      row('2026-12-14', 'Physics', 100), row('2026-12-16', 'Physics', 100), row('2026-12-17', 'Maths', 100),
    ], TODAY);
    expect(result).toEqual({ studied: 100, remaining: 200, days: 10, perDay: 20 });
  });
  it('has no pace on exam day and no remainder once met', () => {
    expect(examPreparation({ ...exam, examDate: TODAY }, target, [], TODAY).perDay).toBeNull();
    expect(examPreparation(exam, target, [row(TODAY, 'Physics', 400)], TODAY).remaining).toBe(0);
  });

  it('starts the suggested pace at the saved target date after the local clock moves back', () => {
    const movedBack = '2026-12-18';
    const futureTarget = { ...target, from: '2026-12-25' };
    const sessions = [row(movedBack, 'Physics', 60), row(futureTarget.from, 'Physics', 100)];
    expect(examPreparation(exam, futureTarget, sessions, movedBack))
      .toEqual({ studied: 0, remaining: 300, days: 4, perDay: 75 });
  });

  it('has no preparation days when the exam moves to or before the target start', () => {
    const futureTarget = { ...target, from: '2026-12-27' };
    for (const examDate of ['2026-12-26', '2026-12-27']) {
      expect(examPreparation({ ...exam, examDate }, futureTarget, [], TODAY))
        .toEqual({ studied: 0, remaining: 300, days: 0, perDay: null });
    }
  });
});

describe('revisionSchedule', () => {
  it('sets the interval from the latest day confidence and prior-day confidence', () => {
    const rows = revisionSchedule(EMPTY_STUDY_PLAN, [
      row(TODAY, 'Low', 30, 2),
      row(TODAY, 'Mid', 30, 3),
      row(TODAY, 'Steady', 30, 4), row('2026-12-18', 'Steady', 30, 5),
      row(TODAY, 'Fresh', 30, 5),
    ], TODAY);
    const due = Object.fromEntries(rows.map(item => [item.subject, item.dueDate]));
    expect(due).toEqual({ Low: '2026-12-20', Mid: '2026-12-22', Steady: '2026-12-26', Fresh: '2026-12-24' });
    expect(rows.map(item => item.subject)).toEqual(['Low', 'Mid', 'Fresh', 'Steady']);
  });

  it('lets a later manual date override the suggestion but ignores a stale one', () => {
    const sessions = [row(TODAY, 'Physics', 30, 2), row(TODAY, 'Maths', 30, 2)];
    const rows = revisionSchedule(plan({ reviewDates: [
      { subject: 'physics', date: '2026-12-30' }, { subject: 'Maths', date: '2026-12-19' },
    ] }), sessions, TODAY);
    expect(rows.find(item => item.subject === 'Physics')).toMatchObject({ dueDate: '2026-12-30', overridden: true });
    expect(rows.find(item => item.subject === 'Maths')).toMatchObject({ dueDate: '2026-12-20', overridden: false });
  });

  it('ignores future-dated sessions', () => {
    expect(revisionSchedule(EMPTY_STUDY_PLAN, [row('2026-12-25', 'Physics')], TODAY)).toEqual([]);
  });

  it('keeps a missed override due until new study and keeps the historical low after revision', () => {
    const schedule = plan({ reviewDates: [{ subject: 'physics', date: '2026-12-16' }] });
    const past = [row('2026-12-12', 'Physics', 30, 5), row('2026-12-12', 'physics', 30, 1)];
    const [missed] = revisionSchedule(schedule, past, TODAY);
    expect(missed).toMatchObject({ latestDate: '2026-12-12', recentConfidence: 1, lowestConfidence: 1,
      interval: 1, dueDate: '2026-12-16', overridden: true });

    const [reviewed] = revisionSchedule(schedule, [...past, row(TODAY, 'Physics', 20, 5)], TODAY);
    expect(reviewed).toMatchObject({ latestDate: TODAY, recentConfidence: 5, lowestConfidence: 1,
      interval: 5, dueDate: '2026-12-24', overridden: false });
  });
});

describe('timetableOccurrences', () => {
  const slot = { subject: 'Physics', weekday: 5, minutes: 60, from: '2026-12-01' }; // Fridays
  it('marks past blocks missed unless enough time was logged, and never marks future blocks missed', () => {
    const result = timetableOccurrences(plan({ timetable: [slot] }), [row('2026-12-18', 'Physics', 30)], TODAY);
    expect(result.map(item => [item.date, item.logged, item.missed])).toEqual([
      ['2026-12-18', 30, true], ['2026-12-25', 0, false],
    ]);
    expect(timetableOccurrences(plan({ timetable: [slot] }), [row('2026-12-18', 'physics', 90)], TODAY)
      .find(item => item.date === '2026-12-18')).toMatchObject({ logged: 60, missed: false });
  });

  it('does not create blocks before the slot start date', () => {
    expect(timetableOccurrences(plan({ timetable: [{ ...slot, from: TODAY }] }), [], TODAY).map(item => item.date)).toEqual(['2026-12-25']);
  });

  it('skips a block without marking it missed', () => {
    const result = timetableOccurrences(plan({
      timetable: [slot], timetableOverrides: [{ subject: 'Physics', date: '2026-12-18', moveTo: null }],
    }), [], TODAY);
    expect(result.map(item => [item.date, item.skipped, item.missed])).toEqual([['2026-12-18', true, false], ['2026-12-25', false, false]]);
  });

  it('shows a moved block on its new day and counts that day\'s logged time', () => {
    const result = timetableOccurrences(plan({
      timetable: [slot], timetableOverrides: [{ subject: 'Physics', date: '2026-12-18', moveTo: '2026-12-19' }],
    }), [row(TODAY, 'Physics', 60)], TODAY);
    expect(result.map(item => [item.date, item.originalDate, item.logged, item.missed])).toEqual([
      ['2026-12-19', '2026-12-18', 60, false], ['2026-12-25', '2026-12-25', 0, false],
    ]);
  });

  it('allocates one day of logged minutes once when a make-up lands on another block', () => {
    const result = timetableOccurrences(plan({
      timetable: [slot, { ...slot, weekday: 6 }],
      timetableOverrides: [{ subject: 'Physics', date: '2026-12-18', moveTo: '2026-12-19' }],
    }), [row(TODAY, 'Physics', 60)], TODAY);
    expect(result.filter(item => item.date === TODAY).reduce((sum, item) => sum + item.logged, 0)).toBe(60);
  });

  it('carries an older make-up into the window across New Year without assigning future logs', () => {
    const today = '2027-01-01';
    const result = timetableOccurrences(plan({
      timetable: [slot],
      timetableOverrides: [
        { subject: 'physics', date: '2026-12-18', moveTo: '2027-01-02' },
        { subject: 'Physics', date: '2026-12-25', moveTo: '2026-12-30' },
      ],
    }), [row('2026-12-25', 'Physics', 60), row('2026-12-30', 'Physics', 20), row('2027-01-02', 'Physics', 60)], today);

    expect(result.map(item => [item.originalDate, item.date, item.logged, item.missed])).toEqual([
      ['2026-12-25', '2026-12-30', 20, true],
      ['2027-01-01', '2027-01-01', 0, false],
      ['2026-12-18', '2027-01-02', 0, false],
    ]);
  });
});
