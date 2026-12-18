import { describe, expect, it } from 'vitest';
import { countdownLabel, daysUntil, isExam, nextExam, parseExams, sortExams, validateExam, type Exam } from './exam';

const TODAY = '2026-12-16';
let n = 0;
const exam = (examDate: string, name = 'Maths', extra: Partial<Exam> = {}): Exam => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  name,
  subject: 'Maths',
  examDate,
  ...extra,
});
const draft = (over: Partial<{ name: string; subject: string; examDate: string }> = {}) => ({
  name: 'Term test',
  subject: 'Maths',
  examDate: '2026-12-20',
  ...over,
});

describe('daysUntil / countdownLabel (5.9 B1, B1-01–07, B1-16)', () => {
  it.each([
    ['2026-12-20', TODAY, 4, '4 days left'],
    ['2026-12-16', TODAY, 0, 'Today'],
    ['2026-12-17', TODAY, 1, '1 day left'],
    ['2026-12-15', TODAY, -1, 'Past'],
    ['2026-12-22', TODAY, 6, '6 days left'],
    ['2026-12-20', '2026-12-17', 3, '3 days left'],
    ['2027-01-02', '2026-12-30', 3, '3 days left'],
    ['2026-01-01', TODAY, -349, 'Past'],
  ])('%s from %s → %i, %s', (date, today, days, label) => {
    expect(daysUntil(date, today)).toBe(days);
    expect(countdownLabel(days)).toBe(label);
  });
});

describe('validateExam (5.2, B1-08–12)', () => {
  it('accepts a normal draft and trims the name and subject', () => {
    expect(validateExam(draft({ name: '  Term   test ', subject: ' Maths ' }), TODAY)).toEqual({
      ok: true,
      value: { name: 'Term test', subject: 'Maths', examDate: '2026-12-20' },
    });
  });

  it.each(['', '   '])('rejects blank name %j (B1-08, B1-09)', (name) => {
    expect(validateExam(draft({ name }), TODAY)).toEqual({ ok: false, errors: { name: 'Exam name is required.' } });
  });

  it('rejects a past date on create (B1-10) and accepts today (B1-11)', () => {
    expect(validateExam(draft({ examDate: '2026-12-15' }), TODAY)).toEqual({
      ok: false,
      errors: { examDate: 'Exam date must be today or later.' },
    });
    expect(validateExam(draft({ examDate: TODAY }), TODAY).ok).toBe(true);
  });

  it.each(['', '2027-04-31', 'invalid', '1999-12-31'])('rejects missing or impossible date %j (B1-12)', (examDate) => {
    const result = validateExam(draft({ examDate }), TODAY);
    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.errors.examDate).toBe(examDate === '' ? 'Exam date is required.' : 'Enter a real date.');
  });

  it('does not apply the session date ceiling to exams', () => {
    expect(validateExam(draft({ examDate: '2031-06-01' }), TODAY).ok).toBe(true);
  });

  it('limits name and subject to 60 characters', () => {
    const long = 'x'.repeat(61);
    expect(validateExam(draft({ name: long }), TODAY)).toMatchObject({ ok: false, errors: { name: expect.any(String) } });
    expect(validateExam(draft({ subject: long }), TODAY)).toMatchObject({ ok: false, errors: { subject: expect.any(String) } });
  });

  it('lets a past exam change its name while its date stays; a changed date must be today or later', () => {
    const past = exam('2026-12-15');
    expect(validateExam(draft({ name: 'Renamed', examDate: '2026-12-15' }), TODAY, past).ok).toBe(true);
    expect(validateExam(draft({ examDate: '2026-12-14' }), TODAY, past).ok).toBe(false);
    expect(validateExam(draft({ examDate: '2026-12-18' }), TODAY, past).ok).toBe(true);
  });
});

describe('nextExam / sortExams', () => {
  it('picks the earliest non-past exam including today (B1-16 keeps past ones out)', () => {
    const a = exam('2026-12-15', 'Past');
    const b = exam('2026-12-20', 'Later');
    const c = exam('2026-12-16', 'Now');
    expect(nextExam([a, b, c], TODAY)).toBe(c);
    expect(nextExam([a], TODAY)).toBeNull();
    expect(nextExam([], TODAY)).toBeNull();
  });

  it('breaks same-day ties by name then id', () => {
    const z = exam('2026-12-20', 'Zoology', { id: '00000000-0000-4000-8000-0000000000aa' });
    const a2 = exam('2026-12-20', 'Algebra', { id: '00000000-0000-4000-8000-0000000000bb' });
    const a1 = exam('2026-12-20', 'Algebra', { id: '00000000-0000-4000-8000-0000000000a0' });
    expect(nextExam([z, a2, a1], TODAY)).toBe(a1);
  });

  it('lists upcoming exams first, then past ones with the most recent first', () => {
    const old = exam('2026-12-01', 'Old');
    const recent = exam('2026-12-14', 'Recent');
    const soon = exam('2026-12-17', 'Soon');
    const far = exam('2027-02-01', 'Far');
    expect(sortExams([old, far, recent, soon], TODAY)).toEqual([soon, far, recent, old]);
  });
});

describe('isExam / parseExams (5.10)', () => {
  const ok = exam('2026-12-15');

  it('accepts a past exam without create-only rules', () => {
    expect(isExam(ok)).toBe(true);
    expect(isExam({ ...ok, subject: '' })).toBe(true);
  });

  it.each([
    ['not an object', 5],
    ['bad id', { ...ok, id: 'abc' }],
    ['untrimmed name', { ...ok, name: ' x' }],
    ['blank name', { ...ok, name: '' }],
    ['non-string subject', { ...ok, subject: 3 }],
    ['impossible date', { ...ok, examDate: '2027-04-31' }],
  ])('rejects %s', (_label, value) => {
    expect(isExam(value)).toBe(false);
  });

  it('parseExams returns the list only when every entry is valid with unique ids', () => {
    expect(parseExams([ok])).toEqual([ok]);
    expect(parseExams([])).toEqual([]);
    expect(parseExams([ok, ok])).toBeNull();
    expect(parseExams([ok, { ...ok, id: 'bad' }])).toBeNull();
    expect(parseExams('x')).toBeNull();
  });
});
