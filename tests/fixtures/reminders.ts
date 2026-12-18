import type { Session } from '../../src/domain/session';

// Fictional four-subject inactivity fixture relative to 2026-12-16 (1.5 F6-11).
export const fourDue: Session[] = [
  {
    id: 'e6000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-10',
    createdAt: Date.parse('2026-12-10T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 45,
    confidence: 3,
  },
  {
    id: 'e6000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-11',
    createdAt: Date.parse('2026-12-11T10:00:00+05:30'),
    subject: 'English',
    minutes: 45,
    confidence: 3,
  },
  {
    id: 'e6000000-0000-4000-8000-000000000003',
    studyDate: '2026-12-12',
    createdAt: Date.parse('2026-12-12T10:00:00+05:30'),
    subject: 'Science',
    minutes: 45,
    confidence: 3,
  },
  {
    id: 'e6000000-0000-4000-8000-000000000004',
    studyDate: '2026-12-13',
    createdAt: Date.parse('2026-12-13T10:00:00+05:30'),
    subject: 'Art',
    minutes: 45,
    confidence: 3,
  },
];

// Fictional overnight rollover fixture relative to 2026-12-16 -> 2026-12-17 (5.8).
export const overnight: Session[] = [
  {
    id: 'e6010000-0000-4000-8000-000000000001',
    studyDate: '2026-12-10',
    createdAt: Date.parse('2026-12-10T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 540,
    confidence: 3,
  },
  {
    id: 'e6010000-0000-4000-8000-000000000002',
    studyDate: '2026-12-14',
    createdAt: Date.parse('2026-12-14T10:00:00+05:30'),
    subject: 'Science',
    minutes: 60,
    confidence: 3,
  },
];
