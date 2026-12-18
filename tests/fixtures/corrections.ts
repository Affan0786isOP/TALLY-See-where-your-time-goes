import type { Session } from '../../src/domain/session';
import { restartSessions } from './history';

const [maths, science] = restartSessions;
if (!maths || !science) throw new Error('Expected two restartSessions fixtures');

// Fictional fixtures relative to 2026-12-16 (1.5 F3-04/05 and F3-07).
export const fullDay: [Session, Session] = [
  { ...maths, minutes: 1000 },
  { ...science, minutes: 440 },
];

export const splitDays: [Session, Session] = [
  { ...fullDay[0] },
  { ...fullDay[1], studyDate: '2026-12-15' },
];
