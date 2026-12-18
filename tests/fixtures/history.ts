import type { Session } from '../../src/domain/session';

// Fictional fixtures relative to 2026-12-16 (1.5 Fixture H, Sample S, F2-04/05).
export const historyH: Session[] = [
  {
    id: 'a1000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 60,
    confidence: 3,
  },
  {
    id: 'a1000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-15',
    createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Geometry',
    minutes: 30,
    confidence: 3,
  },
  {
    id: 'a1000000-0000-4000-8000-000000000003',
    studyDate: '2026-12-13',
    createdAt: Date.parse('2026-12-13T10:00:00+05:30'),
    subject: 'Science',
    topic: 'Motion',
    minutes: 45,
    confidence: 3,
  },
  {
    id: 'a1000000-0000-4000-8000-000000000004',
    studyDate: '2026-12-09',
    createdAt: Date.parse('2026-12-09T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 20,
    confidence: 3,
  },
];

export const sampleS: Session[] = [
  {
    id: 'b2000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 60,
    confidence: 4,
  },
  {
    id: 'b2000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-15',
    createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
    subject: 'English',
    topic: 'Grammar',
    minutes: 60,
    confidence: 3,
  },
  {
    id: 'b2000000-0000-4000-8000-000000000003',
    studyDate: '2026-12-13',
    createdAt: Date.parse('2026-12-13T10:00:00+05:30'),
    subject: 'Science',
    topic: 'Motion',
    minutes: 60,
    confidence: 1,
  },
];

export const restartSessions: Session[] = [
  {
    id: 'c3000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T11:00:00+05:30'),
    subject: 'Maths',
    minutes: 60,
    confidence: 3,
  },
  {
    id: 'c3000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T09:30:00+05:30'),
    subject: 'Science',
    minutes: 30,
    confidence: 3,
  },
];
