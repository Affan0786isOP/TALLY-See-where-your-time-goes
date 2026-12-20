import type { Session } from '../domain/session';
import type { ProfileFocus } from './profileFocus';

export type FocusCredit = { runId: string; sessionIds: readonly string[] };

const MAX_SESSIONS_PER_RUN = 12;

function ownData(value: unknown, names: readonly string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Reflect.ownKeys(value).length === names.length
    && names.every(name => {
      const property = Object.getOwnPropertyDescriptor(value, name);
      return property?.enumerable === true && Object.hasOwn(property, 'value');
    });
}

function dense(value: unknown): value is readonly unknown[] {
  if (!Array.isArray(value) || Reflect.ownKeys(value).length !== value.length + 1) return false;
  return Array.from({ length: value.length }).every((_, index) => {
    const property = Object.getOwnPropertyDescriptor(value, String(index));
    return property?.enumerable === true && Object.hasOwn(property, 'value');
  });
}

/** Optional profile field: one credit per finished run, each session credited at most once (ids compared case-insensitively). */
export function validFocusCredits(
  value: unknown, sessions: readonly Session[], focus: ProfileFocus,
): value is readonly FocusCredit[] {
  if (!dense(value)) return false;
  const known = new Set(sessions.map(session => session.id));
  const live = new Set([...(focus.run ? [focus.run.id] : []), ...focus.pending.map(item => item.review.runId)]);
  const runs = new Set<string>();
  const credited = new Set<string>();
  for (const credit of value) {
    if (!ownData(credit, ['runId', 'sessionIds'])) return false;
    const { runId, sessionIds } = credit;
    if (typeof runId !== 'string' || !runId || live.has(runId) || runs.has(runId)) return false;
    if (!dense(sessionIds) || sessionIds.length < 1 || sessionIds.length > MAX_SESSIONS_PER_RUN) return false;
    runs.add(runId);
    for (const id of sessionIds) {
      if (typeof id !== 'string' || !known.has(id)) return false;
      const folded = id.toLowerCase();
      if (credited.has(folded)) return false;
      credited.add(folded);
    }
  }
  return true;
}

/** Drop credits for deleted sessions; runs left empty are removed. */
export function pruneFocusCredits(
  credits: readonly FocusCredit[], sessions: readonly Session[],
): readonly FocusCredit[] {
  const known = new Set(sessions.map(session => session.id));
  return credits.flatMap(({ runId, sessionIds }) => {
    const kept = sessionIds.filter(id => known.has(id));
    return kept.length ? [{ runId, sessionIds: kept }] : [];
  });
}
