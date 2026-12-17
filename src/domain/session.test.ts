import { expect, it } from 'vitest';
import { isStudyDate } from './calendar';
import { isSession } from './session';

it('checks Gregorian dates without applying a create-time ceiling', () => {
  for (const date of ['2000-01-01', '2000-02-29', '2099-12-31']) expect(isStudyDate(date)).toBe(true);
  for (const date of ['1999-12-31', '2100-02-29', '2026-04-31', '2026-6-01', '2026-13-01']) {
    expect(isStudyDate(date)).toBe(false);
  }
});

it('checks stored session fields and counts Unicode code points', () => {
  const valid = {
    id: '1fa1f704-99e8-48cc-87c5-53916e84be8a', createdAt: 1797465600000,
    studyDate: '2026-12-16', subject: '📚'.repeat(60), topic: 'x'.repeat(120), minutes: 1440, confidence: 5,
  };
  expect(isSession(valid)).toBe(true);
  for (const invalid of [
    { subject: valid.subject + 'x' }, { topic: valid.topic + 'x' }, { subject: '  ' },
    { topic: null }, { createdAt: 1.5 }, { id: '' }, { confidence: 0 }, { confidence: 6 },
    { minutes: 0 }, { minutes: 1441 }, { minutes: '45' }, { minutes: 1.5 },
  ]) expect(isSession({ ...valid, ...invalid })).toBe(false);
});
