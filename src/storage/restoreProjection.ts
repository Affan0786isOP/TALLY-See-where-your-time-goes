import { planFrozenFocusBatch } from '../domain/focusBatch';
import type { FocusPresets } from '../domain/focusPresets';
import { isProfileFocus, type PendingReview, type ProfileFocus } from './profileFocus';
import { isPortableProjection, isProfileState, type FocusSettings, type ProfileState } from './profileModel';
import { generationFor } from './profileReview';
import { isAuthorityStamp, nextStamp, sameAuthorityStamp, type AuthorityData, type AuthorityStamp } from './studyAuthorityModel';

export type RestoreProjection = {
  credits?: ProfileState['credits'];
  workspace?: ProfileState['workspace'];
  data: AuthorityData;
  focus: ProfileFocus;
  presets?: FocusPresets;
  settings?: FocusSettings;
};

function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Reflect.ownKeys(a);
  return keys.length === Reflect.ownKeys(b).length
    && keys.every(key => Object.hasOwn(b, key) && same((a as Record<PropertyKey, unknown>)[key], (b as Record<PropertyKey, unknown>)[key]));
}

/**
 * Plan the restore side of the single destination transaction. Pure: the
 * caller owns the write, the new receipt and the Undo snapshot.
 *
 * Replaces study data, settings and presets with the backup's. Keeps every
 * destination review, adds backup reviews whose run is not already pending,
 * and rebinds all frozen batches to `next`. Returns null, never a partial
 * result, for a running or paused timer on either side, any conflicting
 * version of one run, any frozen ID that collides with a different record or
 * another review, and any batch that is not safe to confirm in the restored
 * history. A batch that fully matches restored sessions is already saved, so
 * its review is dropped rather than risking a second credit.
 */
export function projectRestore(current: ProfileState, incoming: ProfileState, next: AuthorityStamp, undo = false): RestoreProjection | null {
  if (!isProfileState(current) || !isPortableProjection(incoming) || !isAuthorityStamp(next)
    || next.profile !== current.stamp.profile || sameAuthorityStamp(next, current.stamp)
    || current.focus.run || incoming.focus.run) return null;
  const result = projectContents(current, incoming, next, undo);
  if (!result || undo) return result;

  // Undo retains imported reviews as well as recovering any reviews displaced
  // by incoming credits. Check their combined IDs before offering replacement.
  const previous = nextStamp(next, 'undo-restore');
  return previous && projectContents(result, current, previous, true) ? result : null;
}

function projectContents(current: RestoreProjection, incoming: RestoreProjection,
  next: AuthorityStamp, undo: boolean): RestoreProjection | null {
  const { data } = incoming;
  const generation = generationFor(next);
  const kept = new Map(current.focus.pending.map(item => [item.review.runId, item]));
  for (const item of incoming.focus.pending) {
    const match = kept.get(item.review.runId);
    if (match && !same(match.review, item.review)) return null;
  }
  // Destination reviews take their IDs first, then backup reviews that are new.
  const candidates = [...current.focus.pending,
    ...incoming.focus.pending.filter(item => !kept.has(item.review.runId))];
  // New confirmations bind the run to its History entries, even when a
  // restored draft predates preparation and has no frozen session IDs.
  // Backups created before run links were introduced may still contain
  // sessions already identified on this device. Retain that exact evidence.
  const history = new Set(data.sessions.map(row => row.id));
  const credits = new Map<string, readonly string[]>();
  const owners = new Map<string, string>();
  function remember(runId: string, ids: readonly string[]) {
    const previous = credits.get(runId);
    // A local deletion may have shortened the link list for this run.
    const combined = previous && previous.length >= ids.length ? previous : ids;
    if (previous && (!previous.every(id => combined.includes(id)) || !ids.every(id => combined.includes(id)))) return false;
    for (const id of ids) {
      if (owners.has(id) && owners.get(id) !== runId) return false;
      owners.set(id, runId);
    }
    credits.set(runId, combined);
    return true;
  }
  for (const { runId, sessionIds } of incoming.credits ?? []) {
    if (!remember(runId, sessionIds)) return null;
  }
  for (const { runId, sessionIds } of current.credits ?? []) {
    const surviving = sessionIds.filter(id => history.has(id));
    if (surviving.length && !remember(runId, surviving)) return null;
  }
  const reserved = new Set<string>();
  const pending: PendingReview[] = [];
  for (const item of candidates) {
    if (credits.has(item.review.runId)) continue;
    if (!item.batch) { pending.push(item); continue; }
    const batch = { ...item.batch, generation };
    const plan = planFrozenFocusBatch(data.sessions, generation, batch);
    if (plan.status === 'already-saved') {
      if (!remember(item.review.runId, batch.entries.map(row => row.id))) return null;
      continue;
    }
    // Undo retains imported drafts. An over-cap draft remains uncredited and
    // can be corrected with Edit again. Confirmation still enforces the cap.
    if (plan.status !== 'ready-to-confirm' && !(undo && plan.reason === 'daily-limit')) return null;
    for (const { id } of batch.entries) {
      if (reserved.has(id.toLowerCase())) return null;
      reserved.add(id.toLowerCase());
    }
    pending.push({ ...item, batch });
  }
  const focus: ProfileFocus = { run: null, pending };
  if (!isProfileFocus(focus)) return null;
  return {
    data, focus,
    ...(credits.size ? { credits: Array.from(credits, ([runId, sessionIds]) => ({ runId, sessionIds })) } : {}),
    ...(incoming.workspace ? { workspace: incoming.workspace } : {}),
    ...(incoming.presets ? { presets: incoming.presets } : {}),
    ...(incoming.settings ? { settings: incoming.settings } : {}),
  };
}
