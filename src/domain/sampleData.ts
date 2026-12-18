// Fictional starter dataset (1.2 sample S) with positive day offsets relative to local today.
export const sampleData = [
  {
    subject: 'Maths',
    topic: 'Algebra',
    minutes: 60,
    confidence: 4,
    daysAgo: 0,
  },
  {
    subject: 'English',
    topic: 'Grammar',
    minutes: 60,
    confidence: 3,
    daysAgo: 1,
  },
  {
    subject: 'Science',
    topic: 'Motion',
    minutes: 60,
    confidence: 1,
    daysAgo: 3,
  },
] as const;
