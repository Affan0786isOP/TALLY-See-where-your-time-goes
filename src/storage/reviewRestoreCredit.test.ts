import { describe, expect, it } from 'vitest';
import type { Session } from '../domain/session';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const begin = Date.UTC(2026, 11, 19, 10);

const entry: Session = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87',
  studyDate: '2026-12-19',
  createdAt: begin + 33 * 60_000,
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 25,
  confidence: 4,
};

const secondEntry: Session = {
  ...entry, id: '95a03709-4d76-4084-ad32-e495988eb8bc', createdAt: begin + 63 * 60_000,
};

function change(state: ProfileState, token: string, command: ProfileCommand, nowMs = begin) {
  const result = planProfileMutation(state, { token, expected: state.stamp, nowMs, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

// run-1 finished on this device and awaiting review: no frozen batch yet.
function finished(profile: string) {
  const started = change(initialProfile(profile)!, 'start', {
    kind: 'start-focus', id: 'run-1', epochMs: begin, config: { mode: 'countdown', minutes: 25 },
    subject: 'Maths', topic: 'Algebra',
  });
  return change(started, 'finish', {
    kind: 'advance-focus', id: 'run-1', revision: 0, action: { type: 'tick' },
    reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
  });
}

function prepared(profile: string) {
  return change(finished(profile), 'prepare', {
    kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry],
  });
}

function confirmed(profile: string) {
  return change(prepared(profile), 'confirm', { kind: 'confirm-review', id: 'run-1', confirm: true });
}

function legacyHistory(profile: string) {
  return change(initialProfile(profile)!, 'write-history', { kind: 'add-session', session: entry });
}

function exported(source: ProfileState) {
  const file = prepareProfileBackup(source, new Date(begin));
  expect(file).not.toBeNull();
  const inspected = inspectProfileBackup(new TextEncoder().encode(file!.text));
  if (inspected.kind !== 'validated') throw new Error(inspected.kind);
  return inspected.profile;
}

const credit = [{ runId: 'run-1', sessionIds: [entry.id] }];

describe('review credit across backup and restore', () => {
  it('records a credit on confirmation and keeps it through export and inspection', () => {
    const done = confirmed('device-a');
    expect(done.credits).toEqual(credit);
    expect(exported(done).credits).toEqual(credit);
  });

  it('restoring an older backup with the run unprepared, then undoing, restores history once with no pending review', () => {
    const done = confirmed('device-a');
    const older = exported(finished('device-a'));
    const restored = change(done, 'restore', { kind: 'restore', incoming: older, confirm: true }, begin + 1_000);
    expect(restored.data.sessions).toEqual([]);

    const undone = change(restored, 'undo', { kind: 'undo-restore', id: restored.undo!.id, confirm: true }, begin + 2_000);
    expect(undone.data.sessions).toEqual([entry]);
    expect(undone.focus.pending).toEqual([]);
    expect(undone.credits).toEqual(credit);
  });

  it('restoring a newer confirmed backup onto a stale device that left the run unprepared leaves no pending review', () => {
    const newer = exported(confirmed('device-b'));
    const stale = finished('device-a');
    expect(stale.focus.pending.map(item => item.review.runId)).toEqual(['run-1']);

    const restored = change(stale, 'restore', { kind: 'restore', incoming: newer, confirm: true }, begin + 1_000);
    expect(restored.data.sessions).toEqual([entry]);
    expect(restored.focus.pending).toEqual([]);
  });

  it('records a credit for an exact frozen match in a legacy backup and uses it on a later Undo', () => {
    const legacy = exported(legacyHistory('device-b'));
    const matched = change(prepared('device-a'), 'restore-legacy', { kind: 'restore', incoming: legacy, confirm: true }, begin + 1_000);
    expect(matched.focus.pending).toEqual([]);
    expect(matched.credits).toEqual(credit);

    const older = exported(finished('device-b'));
    const restored = change(matched, 'restore-older', { kind: 'restore', incoming: older, confirm: true }, begin + 2_000);
    const undone = change(restored, 'undo', { kind: 'undo-restore', id: restored.undo!.id, confirm: true }, begin + 3_000);
    expect(undone.data.sessions).toEqual([entry]);
    expect(undone.focus.pending).toEqual([]);
    expect(undone.credits).toEqual(credit);
  });

  it('retains a local credit when a legacy backup contains the same History session', () => {
    const legacy = exported(legacyHistory('device-b'));
    expect(legacy.credits).toBeUndefined();

    const restored = change(confirmed('device-a'), 'restore', { kind: 'restore', incoming: legacy, confirm: true }, begin + 1_000);
    expect(restored.data.sessions).toEqual([entry]);
    expect(restored.credits).toEqual(credit);
  });

  it('restores and undoes a backup with an explicit empty credit list', () => {
    const incoming = exported({ ...legacyHistory('device-b'), credits: [] });
    expect(incoming.credits).toEqual([]);

    const restored = change(initialProfile('device-a')!, 'restore', { kind: 'restore', incoming, confirm: true }, begin + 1_000);
    expect(restored.data.sessions).toEqual([entry]);
    const undone = change(restored, 'undo', { kind: 'undo-restore', id: restored.undo!.id, confirm: true }, begin + 2_000);
    expect(undone.data.sessions).toEqual([]);
  });

  it.each([
    { evidence: 'an existing local credit', local: confirmed },
    { evidence: 'an exact frozen match', local: prepared },
  ])('blocks restore when the backup assigns a session from $evidence to a different run', ({ local }) => {
    const current = local('device-a');
    const incoming = exported({ ...legacyHistory('device-b'), credits: [{ runId: 'run-2', sessionIds: [entry.id] }] });

    expect(planProfileMutation(current, {
      token: 'restore', expected: current.stamp, nowMs: begin + 1_000,
      command: { kind: 'restore', incoming, confirm: true },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('restores the full credit after a local session deletion and restores the shortened credit on Undo', () => {
    const started = change(initialProfile('device-a')!, 'start', {
      kind: 'start-focus', id: 'run-1', epochMs: begin, subject: 'Maths', topic: 'Algebra',
      config: { mode: 'pomodoro', transitions: 'fully-automatic', timing: {
        focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 5, rounds: 2,
      } },
    });
    const complete = change(started, 'finish', {
      kind: 'advance-focus', id: 'run-1', revision: 0, action: { type: 'tick' },
      reading: { kind: 'recovery', epochMs: secondEntry.createdAt },
    });
    const split = change(complete, 'prepare', {
      kind: 'prepare-review', id: 'run-1', view: 'separate', excluded: [], entries: [entry, secondEntry],
    });
    const saved = change(split, 'confirm', { kind: 'confirm-review', id: 'run-1', confirm: true });
    const fullCredit = [{ runId: 'run-1', sessionIds: [entry.id, secondEntry.id] }];
    expect(saved.credits).toEqual(fullCredit);

    const shortened = change(saved, 'delete', { kind: 'delete-session', id: secondEntry.id });
    expect(shortened.credits).toEqual(credit);
    const restored = change(shortened, 'restore', { kind: 'restore', incoming: exported(saved), confirm: true }, begin + 1_000);
    expect(restored.data.sessions).toEqual([entry, secondEntry]);
    expect(restored.credits).toEqual(fullCredit);

    const undone = change(restored, 'undo', { kind: 'undo-restore', id: restored.undo!.id, confirm: true }, begin + 2_000);
    expect(undone.data.sessions).toEqual([entry]);
    expect(undone.focus.pending).toEqual([]);
    expect(undone.credits).toEqual(credit);
  });

  it('blocks restore when disjoint credits for the same run would both survive in History', () => {
    const current = confirmed('device-a');
    const history = change(legacyHistory('device-b'), 'write-second', { kind: 'add-session', session: secondEntry });
    const incoming = exported({ ...history, credits: [{ runId: 'run-1', sessionIds: [secondEntry.id] }] });

    expect(planProfileMutation(current, {
      token: 'restore', expected: current.stamp, nowMs: begin + 1_000,
      command: { kind: 'restore', incoming, confirm: true },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('removes the credit when its final session is deleted', () => {
    const removed = change(confirmed('device-a'), 'delete', { kind: 'delete-session', id: entry.id });
    expect(removed.data.sessions).toEqual([]);
    expect(removed.credits ?? []).toEqual([]);
  });
});
