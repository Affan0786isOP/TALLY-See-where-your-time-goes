// QA model only. Callers supply already-attested fictional evidence tokens.
// This cannot read storage, mint evidence, serialize tabs or activate the card.
import type { PeriodComparisonSource } from '../../src/domain/periodComparison';
import { hasConflict, isSession, type Session } from '../../src/domain/session';

type Primary =
  | Readonly<{ state: 'verified-present'; sessions: readonly Session[] }>
  | Readonly<{ state: 'verified-absent' }>
  | Readonly<{ state: 'missing' | 'partial' | 'blocked' | 'invalid' | 'unsupported' }>;

type ReadBoundary =
  | Readonly<{ state: 'settled'; view: string; afterInvalidation: string | null }>
  | Readonly<{ state: 'pending' | 'unconfirmed' | 'unknown' | 'observed-stale' }>;

export type ComparisonObservation = Readonly<{
  primary: Primary;
  recovery: 'verified-absent' | 'present' | 'unchecked' | 'unreadable';
  read: ReadBoundary;
}>;

export type PublishedComparisonView = Readonly<{
  id: string;
  // The modeled observer keeps the last trusted invalidation even if bytes
  // revert. A settled observation must explicitly acknowledge that boundary.
  latestInvalidation: string | null;
  sessions: readonly Session[];
}>;

type Refusal = 'pending' | 'unconfirmed' | 'unknown' | 'observed-stale' | 'different-view'
  | 'recovery-present' | 'recovery-unknown' | 'missing' | 'partial' | 'blocked' | 'invalid' | 'unsupported' | 'view-mismatch';

type Eligibility =
  | { kind: 'blocked'; reason: Refusal }
  | { kind: 'eligible'; source: Extract<PeriodComparisonSource, { kind: 'confirmed-sessions' }> };

const block = (reason: Refusal): Eligibility => ({ kind: 'blocked', reason });

function sameRows(a: readonly Session[], b: readonly Session[]): boolean {
  return a.length === b.length && a.every((row, i) => {
    const other = b[i];
    return other !== undefined && row.id === other.id && row.studyDate === other.studyDate
      && row.createdAt === other.createdAt && row.subject === other.subject && row.topic === other.topic
      && row.minutes === other.minutes && row.confidence === other.confidence;
  });
}

export function inspectFictionalComparisonRead(
  view: PublishedComparisonView,
  observation: ComparisonObservation,
): Eligibility {
  const { primary, recovery, read } = observation;
  if (read.state !== 'settled') return block(read.state);
  if (read.view !== view.id) return block('different-view');
  if (read.afterInvalidation !== view.latestInvalidation) return block('observed-stale');
  if (recovery !== 'verified-absent') return block(recovery === 'present' ? 'recovery-present' : 'recovery-unknown');
  if (primary.state !== 'verified-present' && primary.state !== 'verified-absent') return block(primary.state);

  // A successfully checked missing primary is empty only when recovery is
  // also explicitly absent and the published view is the same empty array.
  const sessions = primary.state === 'verified-present' ? primary.sessions : [];
  if ([...sessions, ...view.sessions].some(row => !isSession(row)) || hasConflict(sessions) || hasConflict(view.sessions)) {
    return block('invalid');
  }
  if (!sameRows(sessions, view.sessions)) return block('view-mismatch');
  return { kind: 'eligible', source: { kind: 'confirmed-sessions', sessions } };
}
