import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { PendingReview } from '../../storage/profileFocus';
import type { ReviewDraft } from '../../storage/reviewDraft';
import { FocusSurface } from './FocusSurface';
import { ReviewEditor, type ReviewEditorProps } from './ReviewEditor';

function review(runId: string): PendingReview {
  return {
    mode: 'stopwatch',
    review: {
      runId, checkElapsed: false,
      rounds: [{
        round: 1, subject: '', topic: '', activeMs: 90_000, endedAt: Date.UTC(2026, 11, 19, 10),
        studyDate: '2026-12-19', provenance: 'observed', unfinished: true,
      }],
    },
  };
}

function setup() {
  const user = userEvent.setup();
  const submit = vi.fn<ReviewEditorProps['onCommand']>().mockResolvedValue(true);
  const reviewDrafts = new Map<string, ReviewDraft>();
  const controller = {
    run: null, projection: null, generation: 1, busy: false, message: undefined,
    manualCompletion: false, confirmCompletion: vi.fn(), start: vi.fn(), act: vi.fn(), discard: vi.fn(),
  };
  const surface = (draft: PendingReview, ids = ['one', 'two']) => (
    <FocusSurface count={ids.length} reviewIds={ids} reviewDrafts={reviewDrafts}
      controller={{ ...controller, pending: draft.review, pendingMode: draft.mode }}
      review={<ReviewEditor key={draft.review.runId} draft={draft} sessions={[]} busy={false} onCommand={submit} />} />
  );
  const { rerender } = render(surface(review('one')));
  return {
    user, submit, reviewDrafts, leaveFocus: () => rerender(<aside>Mini timer</aside>),
    select: (id: string, ids?: string[]) => rerender(surface(review(id), ids)),
  };
}

const button = (name: string) => screen.getByRole('button', { name });

it.each(['Close panel', 'Escape'])('retains partial edits after %s without saving or confirming', async exit => {
  const { user, submit, reviewDrafts } = setup();
  await user.click(button('Review'));
  await user.click(screen.getByRole('radio', { name: 'Separate' }));
  await user.type(screen.getByLabelText('Subject'), 'Mechanics');
  await user.clear(screen.getByLabelText('Minutes'));
  if (exit === 'Escape') await user.keyboard('{Escape}');
  else await user.click(button('Close panel'));
  await waitFor(() => expect(button('Review')).toHaveFocus());
  expect(screen.queryByLabelText('Subject')).toBeNull();
  await user.click(button('Review'));
  expect(screen.getByRole('radio', { name: 'Separate' })).toBeChecked();
  expect(screen.getByLabelText('Subject')).toHaveValue('Mechanics');
  expect(screen.getByLabelText('Minutes')).toHaveValue('');
  expect(submit).not.toHaveBeenCalled();
  await user.click(button('Keep draft'));
  expect(submit).toHaveBeenCalledExactlyOnceWith({
    kind: 'keep-review', id: 'one', draft: expect.objectContaining({ view: 'separate' }),
  });
  expect(reviewDrafts.has('one')).toBe(false);
});

it('isolates pending reviews and restores excluded rounds when switching back', async () => {
  const { user, select, submit } = setup();
  await user.click(button('Review'));
  await user.type(screen.getByLabelText('Subject'), 'Optics');
  await user.click(screen.getByRole('checkbox'));
  select('two');
  expect(screen.getByLabelText('Subject')).toHaveValue('');
  select('one');
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  await user.click(screen.getByRole('checkbox'));
  expect(screen.getByLabelText('Subject')).toHaveValue('Optics');
  expect(submit).not.toHaveBeenCalled();
});

it('retains edits through the mini timer and drops only reviews no longer editable', async () => {
  const { user, leaveFocus, select, reviewDrafts, submit } = setup();
  await user.click(button('Review'));
  await user.type(screen.getByLabelText('Subject'), 'Waves');
  leaveFocus();
  select('one');
  await user.click(button('Review'));
  expect(screen.getByLabelText('Subject')).toHaveValue('Waves');
  select('two', ['two']);
  expect(reviewDrafts.has('one')).toBe(false);
  expect(screen.getByLabelText('Subject')).toHaveValue('');
  expect(submit).not.toHaveBeenCalled();
});
