import { focusReviewEntries, type FocusReview } from '../domain/focusTimer';

export type EntryEdit = {
  subject: string;
  topic: string;
  minutes: string;
  studyDate: string;
  confidence: string;
};

export type ReviewDraft = {
  view: 'grouped' | 'separate';
  excluded: readonly number[];
  edits: Record<string, EntryEdit>;
};

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
    && Reflect.ownKeys(value).length === Object.keys(value).length;
}

// Drafts can be incomplete. Only preparation converts these strings into
// validated History records. Keys refer to rounds within one recorded run.
export function isReviewDraft(value: unknown, review: FocusReview): value is ReviewDraft {
  if (!object(value) || Reflect.ownKeys(value).length !== 3
    || (value.view !== 'grouped' && value.view !== 'separate') || !object(value.edits)
    || !Array.isArray(value.excluded) || value.excluded.length > review.rounds.length
    || Reflect.ownKeys(value.excluded).length !== value.excluded.length + 1) return false;
  const rounds = new Set(review.rounds.map(item => item.round));
  if (new Set(value.excluded).size !== value.excluded.length) return false;
  for (const id of value.excluded) if (!rounds.has(id)) return false;
  for (const [key, edit] of Object.entries(value.edits)) {
    if (!/^(grouped|separate):[1-9]\d?(,[1-9]\d?)*$/.test(key)) return false;
    const ids = key.slice(key.indexOf(':') + 1).split(',').map(Number);
    if (key.startsWith('separate:') && ids.length !== 1) return false;
    if (ids.some((id, i) => !rounds.has(id) || (i > 0 && id <= ids[i - 1]!))) return false;
    // The editor keeps edits from earlier views and exclusion choices. Check
    // each grouped key against its own rounds, independent of the active view.
    if (key.startsWith('grouped:')) {
      const selected = review.rounds.filter(round => ids.includes(round.round));
      const { entries } = focusReviewEntries(selected, 'grouped');
      if (entries.length !== 1 || entries[0]!.rounds.length !== ids.length) return false;
    }
    if (!object(edit) || Reflect.ownKeys(edit).length !== 5
      || typeof edit.subject !== 'string' || edit.subject.length > 240
      || typeof edit.topic !== 'string' || edit.topic.length > 480
      || typeof edit.studyDate !== 'string' || edit.studyDate.length > 16
      || typeof edit.minutes !== 'string' || edit.minutes.length > 16
      || typeof edit.confidence !== 'string' || !/^[1-5]?$/.test(edit.confidence)) return false;
  }
  return true;
}
