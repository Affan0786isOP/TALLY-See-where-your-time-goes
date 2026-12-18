import type { Session } from '../../src/domain/session';

// Fictional comparison records from 4.3 relative to 2026-12-17, used in 4.5 C.
export const filterExample: Session[] = [
  {
    id: 'f4000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-17',
    createdAt: Date.parse('2026-12-17T11:00:00+05:30'),
    subject: 'Science',
    topic: 'Motion',
    minutes: 30,
    confidence: 2,
  },
  {
    id: 'f4000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-17',
    createdAt: Date.parse('2026-12-17T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 45,
    confidence: 4,
  },
  {
    id: 'f4000000-0000-4000-8000-000000000003',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T11:00:00+05:30'),
    subject: 'English',
    topic: 'Grammar',
    minutes: 60,
    confidence: 3,
  },
  {
    id: 'f4000000-0000-4000-8000-000000000004',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Geometry',
    minutes: 25,
    confidence: 5,
  },
  {
    id: 'f4000000-0000-4000-8000-000000000005',
    studyDate: '2026-12-14',
    createdAt: Date.parse('2026-12-14T10:00:00+05:30'),
    subject: 'Science',
    topic: 'Light',
    minutes: 40,
    confidence: 3,
  },
];
