import { describe, expect, it } from 'vitest';
import { planFrozenFocusBatch } from './focusBatch';
import type { Session } from './session';

const generation = 'generation-1';
const date = '2026-12-19';
const first: Session = Object.freeze({
  id: 'aaaaaaaa-ffff-4444-8888-aaaaaaaaaaaa', subject: 'Science', studyDate: date,
  minutes: 20, confidence: 4, createdAt: 1_797_662_000_000,
});
const second: Session = Object.freeze({
  ...first, id: 'bbbbbbbb-ffff-4444-8888-bbbbbbbbbbbb', topic: 'Heat', minutes: 30,
});
const history: Session = Object.freeze({
  ...first, id: 'dddddddd-ffff-4444-8888-dddddddddddd', minutes: 30, subject: 'Maths',
});
const batch = { generation, entries: Object.freeze([first, second]) };

describe('F2 frozen Focus review confirmation', () => {
  it('prepares a full batch without mutating the loaded records or generating new identities', () => {
    const before = Object.freeze([history]);
    const result = planFrozenFocusBatch(before, generation, batch);
    expect(result).toEqual({ status: 'ready-to-confirm', proposal: [history, first, second] });
    if (result.status === 'ready-to-confirm') expect(result.proposal[1]).not.toBe(first);
    expect(before).toEqual([history]);
  });

  it('recognises exactly matching rows after an interrupted save, regardless of storage property order', () => {
    const { subject, ...rest } = first;
    const reordered = { subject, ...rest };
    expect(planFrozenFocusBatch([history, second, reordered], generation, batch))
      .toEqual({ status: 'already-saved' });
  });

  it.each([
    [first], [second], [{ ...first, minutes: 21 }, second],
    [{ ...first, confidence: 5 }, second], [first, { ...second, topic: 'Motion' }],
    [{ ...first, id: first.id.toUpperCase() }, second],
    [{ ...first, hidden: true }, second],
  ])('does not replay partial or changed rows (%j)', (...matches) => {
    expect(planFrozenFocusBatch(matches, generation, batch)).toEqual({ status: 'blocked', reason: 'changed-batch' });
  });

  it.each([null, 'generation-2', ''])('isolates a review after a possible earlier-data reset (%s)', currentGeneration => {
    expect(planFrozenFocusBatch([first, second], currentGeneration, batch))
      .toEqual({ status: 'blocked', reason: 'generation' });
  });

  it('accepts the exact daily ceiling but blocks overflow for the whole batch', () => {
    expect(planFrozenFocusBatch([{ ...history, minutes: 1390 }], generation, batch).status)
      .toBe('ready-to-confirm');
    expect(planFrozenFocusBatch([{ ...history, minutes: 1391 }], generation, batch))
      .toEqual({ status: 'blocked', reason: 'daily-limit' });
  });

  it('rejects duplicate stable IDs, empty batches, and invalid stored fields', () => {
    for (const entries of [[], [first, { ...first, id: first.id.toUpperCase() }], [{ ...first, minutes: 0 }]]) {
      expect(planFrozenFocusBatch([history], generation, { generation, entries }))
        .toEqual({ status: 'blocked', reason: 'invalid-records' });
    }
    expect(planFrozenFocusBatch([{ ...history, confidence: 9 }], generation, batch))
      .toEqual({ status: 'blocked', reason: 'invalid-records' });
  });
});
