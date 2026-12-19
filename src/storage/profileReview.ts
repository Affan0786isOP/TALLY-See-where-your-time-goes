import { planFrozenFocusBatch } from '../domain/focusBatch';
import { focusReviewEntries, type FocusReview } from '../domain/focusTimer';
import type { Session } from '../domain/session';
import { isAuthorityData, type AuthorityStamp } from './studyAuthorityModel';

export type ReviewBatch = {
  generation: string;
  view: 'grouped' | 'separate';
  excluded: readonly number[];
  entries: readonly Session[];
};

export type ReviewCommand =
  | ({ kind: 'prepare-review'; id: string } & Omit<ReviewBatch, 'generation'>)
  | { kind: 'confirm-review'; id: string; confirm: true }
  | { kind: 'reopen-review'; id: string };

export const generationFor = ({ profile, epoch }: AuthorityStamp) => JSON.stringify([profile, epoch]);

function dense(rows: unknown): rows is unknown[] {
  return Array.isArray(rows) && rows.length <= 12 && Reflect.ownKeys(rows).length === rows.length + 1
    && Array.from(rows.keys()).every(key => Object.hasOwn(rows, key));
}

/** A correction can change the proposed date, minutes or text. Its number
 * of entries must still match a single eligible view of the recorded run. */
export function validReviewBatch(batch: unknown, review: FocusReview): batch is ReviewBatch {
  if (!batch || typeof batch !== 'object' || Reflect.ownKeys(batch).length !== 4
    || !('generation' in batch) || typeof batch.generation !== 'string'
    || !('view' in batch) || (batch.view !== 'grouped' && batch.view !== 'separate')
    || !('excluded' in batch) || !dense(batch.excluded)
    || !('entries' in batch) || !dense(batch.entries) || !batch.entries.length) return false;
  const excluded = new Set<number>();
  for (const index of batch.excluded) {
    if (typeof index !== 'number' || excluded.has(index) || !review.rounds.some(round => round.round === index)) return false;
    excluded.add(index);
  }
  const proposed = focusReviewEntries(review.rounds, batch.view, excluded);
  return proposed.entries.length === batch.entries.length && isAuthorityData({
    schemaVersion: 1, sessions: batch.entries, goalMinutes: 600, exams: [], theme: 'system',
  });
}

export function reviewProposal(sessions: readonly Session[], stamp: AuthorityStamp, batch: ReviewBatch) {
  const plan = planFrozenFocusBatch(sessions, generationFor(stamp), batch);
  return plan.status === 'ready-to-confirm' ? plan.proposal : null;
}
