import type { Session } from '../../src/domain/session';

// Fictional comparison fixture from 4.1 relative to 2026-12-16, separate from sampleS.
export const dashboardExample: Session[] = [
  {
    id: 'd5000000-0000-4000-8000-000000000001',
    studyDate: '2026-12-16',
    createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 90,
    confidence: 4,
  },
  {
    id: 'd5000000-0000-4000-8000-000000000002',
    studyDate: '2026-12-15',
    createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
    subject: 'English',
    minutes: 60,
    confidence: 3,
  },
  {
    id: 'd5000000-0000-4000-8000-000000000003',
    studyDate: '2026-12-13',
    createdAt: Date.parse('2026-12-13T10:00:00+05:30'),
    subject: 'Science',
    minutes: 30,
    confidence: 1,
  },
];

// Seven 1,440-minute days ending 2026-12-16 (10,080 min total) for MOB-09.
export const maxWeek: Session[] = [16, 15, 14, 13, 12, 11, 10].map((day, index) => {
  const studyDate = `2026-12-${String(day).padStart(2, '0')}`;
  return {
    id: `d5010000-0000-4000-8000-00000000000${index + 1}`,
    studyDate,
    createdAt: Date.parse(`${studyDate}T10:00:00+05:30`),
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 1440,
    confidence: 3,
  };
});

// Fictional weakest-subject fixtures relative to 2026-12-16 (1.5 F5-16–20, F5-32).
export const confidenceCases: Record<string, Session[]> = {
  'F5-16': [
    {
      id: 'd5160000-0000-4000-8000-000000000001',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T09:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5160000-0000-4000-8000-000000000002',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 5,
    },
    {
      id: 'd5160000-0000-4000-8000-000000000003',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T11:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 5,
    },
    {
      id: 'd5160000-0000-4000-8000-000000000004',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T12:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 2,
    },
    {
      id: 'd5160000-0000-4000-8000-000000000005',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T13:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 2,
    },
    {
      id: 'd5160000-0000-4000-8000-000000000006',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T14:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 2,
    },
  ],
  'F5-17': [
    {
      id: 'd5170000-0000-4000-8000-000000000001',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 3,
    },
    {
      id: 'd5170000-0000-4000-8000-000000000002',
      studyDate: '2026-12-01',
      createdAt: Date.parse('2026-12-01T10:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 1,
    },
  ],
  'F5-18': [
    {
      id: 'd5180000-0000-4000-8000-000000000001',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T09:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5180000-0000-4000-8000-000000000002',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T10:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 5,
    },
    {
      id: 'd5180000-0000-4000-8000-000000000003',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T11:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5180000-0000-4000-8000-000000000004',
      studyDate: '2026-12-16',
      createdAt: Date.parse('2026-12-16T12:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 3,
    },
  ],
  'F5-19': [
    {
      id: 'd5190000-0000-4000-8000-000000000001',
      studyDate: '2026-12-12',
      createdAt: Date.parse('2026-12-12T10:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5190000-0000-4000-8000-000000000002',
      studyDate: '2026-12-15',
      createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 1,
    },
  ],
  'F5-20': [
    {
      id: 'd5200000-0000-4000-8000-000000000001',
      studyDate: '2026-12-15',
      createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5200000-0000-4000-8000-000000000002',
      studyDate: '2026-12-15',
      createdAt: Date.parse('2026-12-15T09:00:00+05:30'),
      subject: 'English',
      minutes: 45,
      confidence: 1,
    },
  ],
  'F5-32': [
    {
      id: 'd5320000-0000-4000-8000-000000000001',
      studyDate: '2026-12-15',
      createdAt: Date.parse('2026-12-15T10:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 4,
    },
    {
      id: 'd5320000-0000-4000-8000-000000000002',
      studyDate: '2026-12-08',
      createdAt: Date.parse('2026-12-08T10:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 1,
    },
    {
      id: 'd5320000-0000-4000-8000-000000000003',
      studyDate: '2026-12-01',
      createdAt: Date.parse('2026-12-01T10:00:00+05:30'),
      subject: 'Science',
      minutes: 45,
      confidence: 1,
    },
  ],
};
