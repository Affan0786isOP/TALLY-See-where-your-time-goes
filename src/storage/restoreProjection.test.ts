import { describe, expect, it } from 'vitest';
import type { FocusPreset } from '../domain/focusPresets';
import type { Session } from '../domain/session';
import { initialProfile, isPortableProjection, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';
import { generationFor } from './profileReview';
import { projectRestore } from './restoreProjection';

const begin = Date.UTC(2026, 11, 19, 10, 0, 0);
const portableStamp = { profile: 'portable', epoch: 0, revision: 0 };
const next = { profile: 'device-a', epoch: 0, revision: 50 };

const session = (id: string, over: Partial<Session> = {}): Session => ({
  id, studyDate: '2026-12-18', createdAt: begin, subject: 'History', minutes: 40, confidence: 5, ...over,
});
const entry = (id: string, over: Partial<Session> = {}): Session => ({
  id, studyDate: '2026-12-19', createdAt: begin + 33 * 60_000, subject: 'Maths', topic: 'Algebra', minutes: 25, confidence: 4, ...over,
});
const E1 = 'a1111111-1111-4111-8111-111111111111';
const E2 = 'b2222222-2222-4222-8222-222222222222';
const preset: FocusPreset = { id: 'p-1', name: 'Deep Work', subject: 'Maths', config: { mode: 'countdown', minutes: 45 } };

let n = 0;
function change(state: ProfileState, command: ProfileCommand): ProfileState {
  const result = planProfileMutation(state, { token: `tok-${++n}`, expected: state.stamp, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  return result.next;
}
const start = (id: string, subject: string): ProfileCommand => ({
  kind: 'start-focus', id, epochMs: begin, config: { mode: 'countdown', minutes: 25 }, subject, topic: 'Topic',
});
const finish = (id: string): ProfileCommand => ({
  kind: 'advance-focus', id, revision: 0, action: { type: 'tick' }, reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
});
function withReview(state: ProfileState, id: string, subject: string, frozen?: Session): ProfileState {
  let s = change(state, start(id, subject));
  s = change(s, finish(id));
  return frozen ? change(s, { kind: 'prepare-review', id, view: 'grouped', excluded: [], entries: [frozen] }) : s;
}
/** The shape a validated backup file yields: no receipts, no run, portable generation. */
function portable(state: ProfileState): ProfileState {
  const { activity: _activity, ...rest } = state;
  void _activity;
  return {
    ...rest, stamp: portableStamp, receipts: [],
    focus: { run: null, pending: state.focus.pending.map(item => item.batch
      ? { ...item, batch: { ...item.batch, generation: generationFor(portableStamp) } } : item) },
  };
}
const destination = () => initialProfile('device-a')!;

describe('projectRestore', () => {
  it('undo restores a full day and retains an imported review without crediting it', () => {
    const before = change(destination(), { kind: 'add-session', session: entry(E2, { minutes: 1440 }) });
    const incoming = portable(withReview(destination(), 'pending-run', 'Maths', entry(E1)));
    const restored = planProfileMutation(before, {
      token: 'replace', expected: before.stamp, nowMs: begin,
      command: { kind: 'restore', incoming, confirm: true },
    });
    if (restored.kind !== 'put' || !restored.next.undo) throw new Error('Restore failed');
    const undone = planProfileMutation(restored.next, {
      token: 'revert', expected: restored.next.stamp, nowMs: begin + 1,
      command: { kind: 'undo-restore', id: restored.next.undo.id, confirm: true },
    });
    if (undone.kind !== 'put') throw new Error(undone.reason);
    expect(undone.next.data).toEqual(before.data);
    expect(undone.next.focus.pending[0]?.batch?.entries).toEqual([entry(E1)]);
    expect(planProfileMutation(undone.next, {
      token: 'credit', expected: undone.next.stamp, nowMs: begin + 2,
      command: { kind: 'confirm-review', id: 'pending-run', confirm: true },
    }).kind).not.toBe('put');
  });

  it('replaces study data, settings and presets and merges reviews under the new generation', () => {
    let dest = change(destination(), { kind: 'add-session', session: session('11111111-1111-4111-8111-111111111111') });
    dest = withReview(dest, 'run-1', 'Maths', entry(E1));
    let src = initialProfile('device-b', { schemaVersion: 1, sessions: [session('22222222-2222-4222-8222-222222222222')], goalMinutes: 480, exams: [], theme: 'dark' })!;
    src = change(src, { kind: 'focus-settings', settings: { sound: false, destination: 'mini' } });
    src = change(src, { kind: 'save-preset', preset, replace: false });
    src = withReview(src, 'run-2', 'Science', entry(E2));
    const incoming = portable(src);
    expect(isPortableProjection(incoming)).toBe(true);

    const result = projectRestore(dest, incoming, next);
    expect(result).not.toBeNull();
    expect(result!.data).toBe(incoming.data);
    expect(result!.settings).toEqual({ sound: false, destination: 'mini' });
    expect(result!.presets).toEqual(incoming.presets);
    expect(result!.focus.run).toBeNull();
    expect(result!.focus.pending.map(item => item.review.runId)).toEqual(['run-1', 'run-2']);
    expect(result!.focus.pending.every(item => item.batch!.generation === generationFor(next))).toBe(true);
  });

  it('prefers the destination review on equal run IDs and keeps unbatched drafts', () => {
    let dest = withReview(destination(), 'run-1', 'Maths');
    dest = change(dest, { kind: 'keep-review', id: 'run-1', draft: { view: 'separate', excluded: [], edits: {} } });
    const incoming = portable(withReview(initialProfile('device-b')!, 'run-1', 'Maths'));
    const result = projectRestore(dest, incoming, next);
    expect(result!.focus.pending).toEqual(dest.focus.pending);
    expect(result!.focus.pending[0]!.draft).toEqual({ view: 'separate', excluded: [], edits: {} });
    expect(result!.settings).toBeUndefined();
    expect(result!.presets).toBeUndefined();
  });

  it('blocks conflicting versions of one run', () => {
    const dest = withReview(destination(), 'run-1', 'Maths');
    const incoming = portable(withReview(initialProfile('device-b')!, 'run-1', 'Science'));
    expect(projectRestore(dest, incoming, next)).toBeNull();
  });

  it('refuses a running or paused destination timer', () => {
    const dest = change(destination(), start('run-9', 'Maths'));
    expect(projectRestore(dest, portable(destination()), next)).toBeNull();
  });

  it('drops a review whose frozen batch is already saved exactly, and blocks changed or partial matches', () => {
    const dest = withReview(destination(), 'run-1', 'Maths', entry(E1));
    const saved = (over: Partial<Session> = {}) => portable(change(initialProfile('device-b')!, { kind: 'add-session', session: entry(E1, over) }));
    expect(projectRestore(dest, saved(), next)!.focus.pending).toEqual([]);
    expect(projectRestore(dest, saved({ minutes: 26 }), next)).toBeNull();
    expect(projectRestore(dest, saved({ id: E1.toUpperCase() }), next)).toBeNull();
  });

  it('blocks a frozen ID shared by a destination and an incoming review', () => {
    const dest = withReview(destination(), 'run-1', 'Maths', entry(E1));
    const incoming = portable(withReview(initialProfile('device-b')!, 'run-2', 'Science', entry(E1.toUpperCase())));
    expect(projectRestore(dest, incoming, next)).toBeNull();
  });

  it('blocks a frozen ID collision visible only when Undo brings back a displaced review', () => {
    const dest = withReview(destination(), 'run-1', 'Maths', entry(E1));
    const prepared = withReview(initialProfile('device-b')!, 'run-1', 'Maths', entry(E2));
    const credited = change(prepared, { kind: 'confirm-review', id: 'run-1', confirm: true });
    const incoming = portable(withReview(credited, 'run-2', 'Science', entry(E1, { subject: 'Science' })));
    expect(isPortableProjection(incoming)).toBe(true);
    expect(incoming.credits).toEqual([{ runId: 'run-1', sessionIds: [E2] }]);
    // Restore drops run-1 because of its credit. Undo would retain run-2 and restore run-1, both claiming E1.
    expect(projectRestore(dest, incoming, next)).toBeNull();
  });

  it('blocks a batch that would exceed the daily limit in the restored history', () => {
    const dest = withReview(destination(), 'run-1', 'Maths', entry(E1));
    const full = portable(change(initialProfile('device-b')!, { kind: 'add-session', session: session('33333333-3333-4333-8333-333333333333', { studyDate: '2026-12-19', minutes: 1430 }) }));
    expect(projectRestore(dest, full, next)).toBeNull();
  });

  it('rejects a non-portable source or an unusable next stamp', () => {
    const dest = destination();
    const incoming = portable(destination());
    expect(projectRestore(dest, { ...incoming, stamp: { ...portableStamp, revision: 1 } }, next)).toBeNull();
    expect(projectRestore(dest, incoming, dest.stamp)).toBeNull();
    expect(projectRestore(dest, incoming, { ...next, profile: 'other' })).toBeNull();
    expect(projectRestore(dest, incoming, next)).not.toBeNull();
  });
});
