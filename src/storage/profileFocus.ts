import {
  startFocusTimer, transitionFocusTimer,
  type FocusAction, type FocusConfig, type FocusReading, type FocusReview, type FocusRun,
} from '../domain/focusTimer';
import { isReviewDraft, type ReviewDraft } from './reviewDraft';
import { isFocusRun } from '../domain/focusRunValidation';
import { isFocusSnapshot } from './focusTimerStore';
import { validReviewBatch, type ReviewBatch } from './profileReview';

export class FocusWriteAborted extends Error {}

export type PendingReview = { mode: FocusConfig['mode']; review: FocusReview; batch?: ReviewBatch; draft?: ReviewDraft };
export type ProfileFocus = { run: FocusRun | null; pending: readonly PendingReview[] };
export type ProfileFocusCommand =
  | { kind: 'start-focus'; id: string; config: FocusConfig; epochMs: number; subject: string; topic: string }
  | { kind: 'advance-focus'; id: string; revision: number; action: FocusAction; reading: FocusReading & { dateAt?: never } }
  | { kind: 'cancel-focus'; id: string; revision: number; confirm: true }
  | { kind: 'discard-review'; id: string; confirm: true };

function fields(value: unknown, names: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Reflect.ownKeys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}

export function isProfileFocus(value: unknown): value is ProfileFocus {
  if (!fields(value, ['run', 'pending']) || (value.run !== null && !isFocusRun(value.run))
    || !Array.isArray(value.pending) || Reflect.ownKeys(value.pending).length !== value.pending.length + 1) return false;
  const ids = new Set(value.run ? [value.run.id] : []);
  for (const item of value.pending as unknown[]) {
    if (!fields(item, ['mode', 'review']) && !fields(item, ['mode', 'review', 'batch'])
      && !fields(item, ['mode', 'review', 'draft'])) return false;
    const snapshot: unknown = { schemaVersion: 1, generation: 1,
      data: { kind: 'pending', mode: item.mode, review: item.review } };
    if (!isFocusSnapshot(snapshot) || snapshot.data.kind !== 'pending') return false;
    if (Object.hasOwn(item, 'batch') && !validReviewBatch(item.batch, snapshot.data.review)) return false;
    if (Object.hasOwn(item, 'draft') && !isReviewDraft(item.draft, snapshot.data.review)) return false;
    const id = snapshot.data.review.runId;
    if (ids.has(id)) return false;
    ids.add(id);
  }
  return true;
}

/** Derive from the transaction's run. Never accept caller-supplied elapsed
 * rounds or credit History as a side effect of finishing a timer. */
export function changeProfileFocus(current: ProfileFocus, command: ProfileFocusCommand): ProfileFocus | null {
  const { run, pending } = current;
  switch (command.kind) {
    case 'start-focus': {
      if (run || pending.some(item => item.review.runId === command.id)) return null;
      const topic = { subject: command.subject, topic: command.topic };
      return { run: startFocusTimer(command.id, command.config, command.epochMs, topic), pending };
    }
    case 'advance-focus': {
      if (!run) return null;
      const transition = transitionFocusTimer(run, command, command.action, command.reading);
      if (transition.kind === 'unchanged') return null;
      if (transition.kind === 'updated') return { run: transition.run, pending };
      return { run: null, pending: [...pending, { mode: run.config.mode, review: transition.review }] };
    }
    case 'cancel-focus':
      return command.confirm === true && run && run.id === command.id && run.revision === command.revision
        ? { run: null, pending } : null;
    case 'discard-review': {
      const keep = pending.filter(item => item.review.runId !== command.id);
      return command.confirm === true && keep.length < pending.length ? { run, pending: keep } : null;
    }
  }
}
