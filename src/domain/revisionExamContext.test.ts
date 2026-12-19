import type { Exam } from './exam';
import { revisionExamContext, type RevisionExamSource } from './revisionExamContext';
import type { Session } from './session';

const TODAY = '2026-12-19';
const session = (subject: string, studyDate: string): Session =>
  ({ id: crypto.randomUUID(), createdAt: 1, subject, studyDate, minutes: 20, confidence: 3 });
const exam = (subject: string, examDate: string, name = subject): Exam =>
  ({ id: crypto.randomUUID(), subject, examDate, name });
const source = (exams: readonly Exam[]): RevisionExamSource => ({ kind: 'confirmed-exams', exams });
const project = (sessions: readonly Session[], exams: readonly Exam[], today = TODAY) =>
  revisionExamContext({ kind: 'confirmed-sessions', sessions }, source(exams), today);

describe('fixture candidate: exam context, not an exam-based ranking', () => {
  it('retains the longest gap even when a different due subject has an earlier exam', () => {
    const mathExam = exam('  MATHS ', '2026-12-25');
    const result = project(
      [session('Maths', '2026-12-11'), session('Science', '2026-12-16')],
      [Object.freeze(exam('Science', '2026-12-20')), Object.freeze(mathExam)],
    );
    expect(result).toMatchObject({ kind: 'due', subject: { subject: 'Maths', days: 8 }, matchingExam: mathExam });
  });

  it('preserves original tie ordering and picks the nearest same-key exam, including today', () => {
    const artToday = exam('ART', TODAY, 'Art today');
    expect(project(
      [session('Science', '2026-12-16'), session('Art', '2026-12-16')],
      [exam('Art', '2026-12-18'), exam('Science', TODAY), exam('Art', '2026-12-20'), artToday],
    )).toMatchObject({ kind: 'due', subject: { key: 'art' }, matchingExam: artToday });
  });

  it('ignores unmatched, unlabeled, and past exams; never invents unlogged subjects', () => {
    expect(project([session('Maths', '2026-12-11')], [
      exam('Math', TODAY), exam('', TODAY), exam('Maths', '2026-12-18'),
    ])).toMatchObject({ kind: 'due', subject: { key: 'maths' }, matchingExam: null });
    expect(project([session('Science', '2026-12-20')], [exam('Maths', TODAY)])).toEqual({ kind: 'nothing-due' });
  });

  it('follows local calendar-date rollover without writing anything', () => {
    const sessions = Object.freeze([Object.freeze(session('Science', '2026-12-17'))]);
    const exams = Object.freeze([Object.freeze(exam('Science', '2026-12-20'))]);
    expect(project(sessions, exams)).toEqual({ kind: 'nothing-due' });
    expect(project(sessions, exams, '2026-12-20')).toMatchObject({ kind: 'due', subject: { days: 3 }, matchingExam: exams[0] });
  });

  it('refuses missing verification or invalid local dates instead of guessing', () => {
    expect(revisionExamContext({ kind: 'unavailable' }, source([]), TODAY)).toEqual({ kind: 'unavailable' });
    expect(revisionExamContext({ kind: 'confirmed-sessions', sessions: [] }, { kind: 'unavailable' }, TODAY)).toEqual({ kind: 'unavailable' });
    expect(project([], [], '2026-02-30')).toEqual({ kind: 'unavailable' });
  });
});
