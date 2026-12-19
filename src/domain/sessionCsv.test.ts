import { expect, it } from 'vitest';
import type { Session } from './session';
import { createSessionsCsv } from './sessionCsv';

const session: Session = {
  id: '1fa1f704-99e8-48cc-87c5-53916e84be8a',
  createdAt: 1797465600000,
  studyDate: '2026-12-16',
  subject: 'Science',
  minutes: 30,
  confidence: 4,
};
const exportedAt = new Date(2026, 11, 19, 0, 2, 3);
const header = '\uFEFFDate,Subject,Topic,Minutes,Confidence\r\n';

it('exports only the provided rows in display order, with no IDs or timestamps', () => {
  const result = createSessionsCsv([
    session,
    { ...session, studyDate: '2026-12-17', subject: 'Maths', topic: 'Algebra', minutes: 60, confidence: 2 },
  ], 'all', exportedAt);

  expect(result?.text).toBe(header + '2026-12-16,"Science","",30,4\r\n'
    + '2026-12-17,"Maths","Algebra",60,2\r\n');
  expect(result?.filename).toBe('tally-sessions-all-2026-12-19-000203.csv');
});

it('preserves Unicode, commas, quotes and embedded line breaks in text cells', () => {
  const result = createSessionsCsv([
    { ...session, subject: 'विज्ञान, علوم', topic: 'note: "पढ़ना"\r\nthen\nréviser 🎧' },
  ], 'filtered', exportedAt);

  expect(result?.text).toBe(header + '2026-12-16,"विज्ञान, علوم","note: ""पढ़ना""\r\nthen\nréviser 🎧",30,4\r\n');
  expect(result?.filename).toBe('tally-sessions-filtered-2026-12-19-000203.csv');
  expect(Array.from(new TextEncoder().encode(result!.text).slice(0, 3))).toEqual([239, 187, 191]);
});

it.each(['=', '+', '-', '@', '\t', '\r'])('quotes and prefixes leading %j in both free-text columns', (prefix) => {
  const value = prefix + '1';
  const result = createSessionsCsv([{ ...session, subject: value, topic: value }], 'filtered', exportedAt);
  expect(result?.text).toBe(header + `2026-12-16,"'${value}","'${value}",30,4\r\n`);
});

it('does not prefix internal symbols, a literal apostrophe, or numeric-looking text', () => {
  const result = createSessionsCsv([
    { ...session, subject: '0012', topic: "'@home = ok" },
  ], 'filtered', exportedAt);
  expect(result?.text).toBe(header + '2026-12-16,"0012","\'@home = ok",30,4\r\n');
});

it('does not export an empty filtered or all-sessions list', () => {
  expect(createSessionsCsv([], 'filtered', exportedAt)).toBeNull();
  expect(createSessionsCsv([], 'all', exportedAt)).toBeNull();
});

it('rejects an invalid export date instead of creating a misleading filename', () => {
  expect(() => createSessionsCsv([session], 'all', new Date(NaN))).toThrow(RangeError);
});
