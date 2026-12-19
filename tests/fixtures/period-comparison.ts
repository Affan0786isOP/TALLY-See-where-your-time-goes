import type { Session } from '../../src/domain/session';

export const PERIOD_TODAY = '2026-12-19';
export const periodSessions: Session[] = [
  ['2026-12-05', 9],
  ['2026-12-06', 10],
  ['2026-12-12', 20],
  ['2026-12-13', 30],
  ['2026-12-19', 60],
  ['2026-12-20', 120],
].map(([studyDate, minutes], index) => ({
  studyDate: String(studyDate),
  minutes: Number(minutes),
  id: `4f5c70ac-a770-4d9f-b1bc-ecc0d5ab30${String(index).padStart(2, '0')}`,
  createdAt: Date.UTC(2026, 11, 19, 13, index),
  subject: 'Science',
  confidence: 3,
}));
