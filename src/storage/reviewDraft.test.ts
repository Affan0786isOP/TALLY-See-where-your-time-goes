import { expect, it } from 'vitest';
import type { FocusReview, FocusRound } from '../domain/focusTimer';
import { isReviewDraft, type ReviewDraft } from './reviewDraft';

function round(id: number, subject: string, studyDate = '2026-12-19'): FocusRound {
  return {
    round: id, subject, topic: '', studyDate, activeMs: 60_000,
    endedAt: Date.parse(studyDate + 'T12:00:00Z') + id * 120_000,
    provenance: 'observed', unfinished: false,
  };
}

const review: FocusReview = {
  runId: 'review-1', checkElapsed: false,
  rounds: [round(1, 'Maths'), round(2, 'Physics'), round(3, 'maths'), round(4, 'Maths', '2026-12-20')],
};
const edit = { subject: 'Draft', topic: '', studyDate: '', minutes: '', confidence: '' };

it('keeps incomplete edits from other views and exclusion choices across serialization', () => {
  const draft: ReviewDraft = {
    view: 'separate', excluded: [1, 2],
    edits: {
      'grouped:1,3': edit, 'grouped:3': { ...edit, subject: 'One round' },
      'separate:1': { ...edit, minutes: '2' }, 'separate:3': { ...edit, topic: 'Algebra' },
    },
  };
  const saved = JSON.parse(JSON.stringify(draft));
  expect(isReviewDraft(saved, review)).toBe(true);
  expect(isReviewDraft({ ...saved, view: 'grouped', excluded: [1, 2, 3, 4] }, review)).toBe(true);
  expect(saved).toEqual(draft);
});

it.each(['grouped:1,2', 'grouped:1,4', 'grouped:3,1', 'grouped:1,1', 'separate:1,3'])(
  'rejects an impossible edit key %s even when the affected rounds are excluded',
  key => {
    expect(isReviewDraft({ view: 'separate', excluded: [1, 2, 4], edits: { [key]: edit } }, review)).toBe(false);
  },
);

it('rejects hidden edits that would silently disappear during backup', () => {
  const edits = Object.defineProperty({}, 'grouped:1', { value: edit, enumerable: false });
  expect(isReviewDraft({ view: 'grouped', excluded: [], edits }, review)).toBe(false);
  expect(isReviewDraft({ view: 'grouped', excluded: [], edits: { [Symbol('draft')]: edit } }, review)).toBe(false);
});
