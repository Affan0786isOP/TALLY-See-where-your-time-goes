import { isStudyDate } from './calendar';

export interface Session {
  id: string;
  studyDate: string;
  createdAt: number;
  subject: string;
  topic?: string;
  minutes: number;
  confidence: number;
}

export function whole(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max;
}

export function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<Session>;
  return typeof s.id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s.id)
    && isStudyDate(s.studyDate)
    && typeof s.createdAt === 'number' && Number.isSafeInteger(s.createdAt) && s.createdAt >= 0
    && typeof s.subject === 'string' && s.subject === s.subject.trim().replace(/\s+/g, ' ')
    && whole([...s.subject].length, 60)
    && (s.topic === undefined || (typeof s.topic === 'string' && s.topic === s.topic.trim()
      && whole([...s.topic].length, 120)))
    && whole(s.minutes, 1440) && whole(s.confidence, 5);
}

export function hasConflict(sessions: readonly Session[]): boolean {
  const ids = new Set<string>();
  const totals = new Map<string, number>();
  for (const session of sessions) {
    const minutes = (totals.get(session.studyDate) ?? 0) + session.minutes;
    if (minutes > 1440 || ids.has(session.id)) return true;
    ids.add(session.id);
    totals.set(session.studyDate, minutes);
  }
  return false;
}
