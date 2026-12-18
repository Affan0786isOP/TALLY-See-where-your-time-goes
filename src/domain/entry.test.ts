import { fullDay, splitDays } from '../../tests/fixtures/corrections';
import { sampleS } from '../../tests/fixtures/history';
import { type Draft, subjectSuggestions, validateDraft } from './entry';
import type { Session } from './session';

const TODAY = '2026-12-16';
const draft = (over: Partial<Draft> = {}): Draft => ({
  subject: 'Maths', topic: '', minutes: '45', date: TODAY, confidence: '3', ...over,
});
const session = (over: Partial<Session> = {}): Session => ({
  id: 'a', createdAt: 1, studyDate: TODAY, minutes: 45, confidence: 3, subject: 'Maths', ...over,
});
const errors = (d: Draft, sessions: Session[] = [], editingId?: string) => {
  const result = validateDraft(d, sessions, TODAY, editingId);
  return result.ok ? {} : result.errors;
};

describe('validateDraft (5.2)', () => {
  it('F1-01: accepts the default entry and normalises it', () => {
    const result = validateDraft(draft({ topic: ' Algebra ' }), [], TODAY);
    expect(result).toEqual({ ok: true, value: { studyDate: TODAY, subject: 'Maths', topic: 'Algebra', minutes: 45, confidence: 3 } });
  });
  it('trims and collapses whitespace in the subject and omits a blank topic', () => {
    const result = validateDraft(draft({ subject: '  Applied   Maths ', topic: '   ' }), [], TODAY);
    expect(result).toMatchObject({ ok: true, value: { subject: 'Applied Maths' } });
    expect(result.ok && 'topic' in result.value).toBe(false);
  });
  it('requires each field with its own message', () => {
    expect(errors(draft({ subject: ' ', minutes: '', date: '', confidence: '' }))).toEqual({
      subject: 'Subject is required.',
      minutes: 'Study duration is required.',
      date: 'Study date is required.',
      confidence: 'Select a confidence rating.',
    });
  });
  it('V-06: counts code points, so 60 emoji pass and 61 fail', () => {
    expect(errors(draft({ subject: '😀'.repeat(60) }))).toEqual({});
    expect(errors(draft({ subject: '😀'.repeat(61) })).subject).toBe('Use 60 characters or fewer for the subject.');
  });
  it('limits the topic to 120 code points', () => {
    expect(errors(draft({ topic: 'a'.repeat(120) }))).toEqual({});
    expect(errors(draft({ topic: 'a'.repeat(121) })).topic).toBe('Use 120 characters or fewer for the topic.');
  });
  it('accepts whole minutes 1 to 1440 only', () => {
    for (const bad of ['0', '1441', '1.5', '1e2', '-5', '4 5', 'abc', '١٢']) {
      expect(errors(draft({ minutes: bad })).minutes).toBe('Enter a whole number from 1 to 1,440 minutes.');
    }
    expect(errors(draft({ minutes: '1' }))).toEqual({});
    expect(errors(draft({ minutes: '1440' }))).toEqual({});
  });
  it('rejects invalid, early and future dates with the long today in the message', () => {
    const message = 'Enter a valid date from 1 January 2000 to 16 December 2026.';
    for (const bad of ['invalid', '1999-12-31', '2026-12-17', '2026-02-30']) expect(errors(draft({ date: bad })).date).toBe(message);
    expect(errors(draft({ date: '2000-01-01' }))).toEqual({});
  });
  it('rejects ratings outside 1 to 5', () => {
    expect(errors(draft({ confidence: '6' })).confidence).toBe('Select a rating from 1 to 5.');
    expect(errors(draft({ confidence: '5' }))).toEqual({});
  });
  it('rejects capacity excess with the exact remaining minutes', () => {
    const existing = [session({ minutes: 1400 })];
    expect(errors(draft({ minutes: '41' }), existing).minutes).toBe(
      'Total study time for this date cannot exceed 1,440 minutes. You can add up to 40 more minutes.',
    );
    expect(errors(draft({ minutes: '40' }), existing)).toEqual({});
    expect(errors(draft({ minutes: '2' }), [session({ minutes: 1439 })]).minutes).toContain('1 more minute.');
    expect(errors(draft({ minutes: '1' }), [session({ minutes: 1440 })]).minutes).toBe(
      'Total study time for this date cannot exceed 1,440 minutes. No minutes remain on this date.',
    );
  });
  it('F3-04: rejects a same-day replacement above the remaining capacity', () => {
    expect(errors(draft({ subject: 'Science', minutes: '441' }), fullDay, fullDay[1].id).minutes).toBe(
      'Total study time for this date cannot exceed 1,440 minutes. You can add up to 440 more minutes.',
    );
  });
  it('F3-05: accepts an unchanged replacement on a full day', () => {
    expect(validateDraft(draft({ subject: 'Science', minutes: '440' }), fullDay, TODAY, fullDay[1].id)).toMatchObject({
      ok: true, value: { studyDate: TODAY, minutes: 440 },
    });
  });
  it('F3-06: rejects moving a session onto a full destination date', () => {
    const sessions = [
      session({ id: 'other', subject: 'Science', minutes: 1440 }),
      session({ studyDate: '2026-12-15' }),
    ];
    expect(errors(draft(), sessions, 'a').minutes).toBe(
      'Total study time for this date cannot exceed 1,440 minutes. No minutes remain on this date.',
    );
  });
  it('F3-07: accepts moving a session that fills the destination date', () => {
    const original = splitDays[1];
    const result = validateDraft(draft({ subject: 'Science', minutes: '440' }), splitDays, TODAY, original.id);
    expect(result.ok).toBe(true);
    if (result.ok) expect({ ...original, ...result.value }).toEqual(fullDay[1]);
    expect(original.studyDate).toBe('2026-12-15');
  });
  it('F3-16: rejects a negative replacement duration for Sample S', () => {
    const mathsId = sampleS.find((s) => s.subject === 'Maths')?.id;
    expect(errors(draft({ minutes: '-30' }), sampleS, mathsId).minutes).toBe(
      'Enter a whole number from 1 to 1,440 minutes.',
    );
  });
});

describe('subjectSuggestions', () => {
  it('lists each subject once, using the latest created spelling', () => {
    const sessions = [
      session({ id: '1', createdAt: 1, subject: 'maths' }),
      session({ id: '2', createdAt: 3, subject: 'Maths' }),
      session({ id: '3', createdAt: 2, subject: 'Science' }),
    ];
    expect(subjectSuggestions(sessions)).toEqual(['Maths', 'Science']);
  });

  it('F5-33: cleans the label, breaks creation ties by higher ID and ignores future labels through today', () => {
    const older = session({ id: '1', createdAt: 2, subject: 'applied maths' });
    const backdated = session({ id: '2', createdAt: 2, subject: ' Applied   Maths ', studyDate: '2026-12-09' });
    const future = session({ id: '3', createdAt: 3, subject: 'APPLIED MATHS', studyDate: '2026-12-17' });
    expect(subjectSuggestions([backdated, older, future], TODAY)).toEqual(['Applied Maths']);
    expect(subjectSuggestions([future, older, backdated], TODAY)).toEqual(['Applied Maths']);
    expect(subjectSuggestions([older, future], TODAY)).toEqual(['applied maths']);
  });
});
