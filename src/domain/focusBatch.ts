import { hasConflict, isSession, type Session } from './session';

export type FrozenFocusBatch = {
  generation: string | null;
  entries: readonly Readonly<Session>[];
};

type FocusBatchPlan =
  | { status: 'ready-to-confirm'; proposal: readonly Session[] }
  | { status: 'already-saved' }
  | { status: 'blocked'; reason: 'generation' | 'invalid-records' | 'changed-batch' | 'daily-limit' };

function identity(session: Readonly<Session>) {
  return session.id.toLowerCase();
}

function repeatedId(entries: readonly Readonly<Session>[]) {
  return new Set(entries.map(identity)).size !== entries.length;
}

function sameEntry(current: Readonly<Session>, frozen: Readonly<Session>) {
  // Treat an additional or altered stored field as a conflict, not an acknowledgement.
  const actual = Object.entries(current).filter(([, value]) => value !== undefined);
  const expected = Object.entries(frozen).filter(([, value]) => value !== undefined);
  return actual.length === expected.length
    && expected.every(([key, value]) => Object.hasOwn(current, key)
      && Object.is(current[key as keyof Session], value));
}

/**
 * Plan an explicit F2 confirmation against a validated fresh snapshot. This
 * function never saves, clears a draft, regenerates an ID, or claims that a
 * caller's snapshot is fresh. Pending reviews do not count toward statistics.
 */
export function planFrozenFocusBatch(
  current: readonly Readonly<Session>[],
  currentGeneration: string | null,
  frozen: FrozenFocusBatch,
): FocusBatchPlan {
  if (!currentGeneration || frozen.generation !== currentGeneration) {
    return { status: 'blocked', reason: 'generation' };
  }
  if (!frozen.entries.length || !current.every(isSession) || !frozen.entries.every(isSession)
    || repeatedId(current) || repeatedId(frozen.entries) || hasConflict(current) || hasConflict(frozen.entries)) {
    return { status: 'blocked', reason: 'invalid-records' };
  }

  const liveById = new Map(current.map(entry => [identity(entry), entry]));
  let present = 0;
  for (const entry of frozen.entries) {
    const match = liveById.get(identity(entry));
    if (!match) continue;
    if (!sameEntry(match, entry)) return { status: 'blocked', reason: 'changed-batch' };
    present++;
  }
  if (present === frozen.entries.length) return { status: 'already-saved' };
  if (present) return { status: 'blocked', reason: 'changed-batch' };

  const proposal = [...current.map(entry => ({ ...entry })), ...frozen.entries.map(entry => ({ ...entry }))];
  return hasConflict(proposal)
    ? { status: 'blocked', reason: 'daily-limit' }
    : { status: 'ready-to-confirm', proposal };
}
