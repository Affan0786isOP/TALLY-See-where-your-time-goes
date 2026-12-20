import { describe, expect, it } from 'vitest';
import type { FocusPreset } from '../domain/focusPresets';
import type { Session } from '../domain/session';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import {
  initialProfile,
  isProfileState,
  planProfileMutation,
  type ProfileCommand,
  type ProfileState,
} from './profileModel';

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * DAY_MS;
const begin = Date.UTC(2026, 11, 19, 10, 0, 0);

const sessionA: Session = {
  id: '11111111-1111-4111-8111-111111111111',
  studyDate: '2026-12-18',
  createdAt: begin - DAY_MS,
  subject: 'History',
  minutes: 40,
  confidence: 5,
};

const sessionB: Session = {
  id: '22222222-2222-4222-8222-222222222222',
  studyDate: '2026-12-19',
  createdAt: begin,
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 35,
  confidence: 4,
};

const sessionC: Session = {
  id: '33333333-3333-4333-8333-333333333333',
  studyDate: '2026-12-19',
  createdAt: begin + 60_000,
  subject: 'Science',
  minutes: 25,
  confidence: 3,
};

const presetA: FocusPreset = {
  id: 'p-1',
  name: 'Deep Work',
  subject: 'History',
  config: { mode: 'countdown', minutes: 45 },
};

const presetB: FocusPreset = {
  id: 'p-2',
  name: 'Maths Sprint',
  subject: 'Maths',
  config: { mode: 'countdown', minutes: 25 },
};

function change(
  state: ProfileState,
  token: string,
  command: ProfileCommand,
  nowMs = begin,
): ProfileState {
  const result = planProfileMutation(state, {
    token,
    expected: state.stamp,
    nowMs,
    command,
  });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

function makeBackup(source: ProfileState, when = new Date(begin)): ProfileState {
  const prepared = prepareProfileBackup(source, when);
  expect(prepared).not.toBeNull();
  const inspected = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
  expect(inspected.kind).toBe('validated');
  if (inspected.kind !== 'validated') throw new Error(inspected.kind);
  return inspected.profile;
}

function buildDestination(): ProfileState {
  let state = initialProfile('device-a')!;
  state = change(state, 'dest-session', { kind: 'add-session', session: sessionA });
  state = change(state, 'dest-goal', { kind: 'set-goal', minutes: 480 });
  state = change(state, 'dest-theme', { kind: 'set-theme', theme: 'light' });
  state = change(state, 'dest-settings', {
    kind: 'focus-settings',
    settings: { sound: true, destination: 'focus' },
  });
  state = change(state, 'dest-preset', {
    kind: 'save-preset',
    preset: presetA,
    replace: false,
  });
  return state;
}

function buildSource(profile = 'device-b'): ProfileState {
  let state = initialProfile(profile)!;
  state = change(state, 'src-session', { kind: 'add-session', session: sessionB });
  state = change(state, 'src-goal', { kind: 'set-goal', minutes: 300 });
  state = change(state, 'src-theme', { kind: 'set-theme', theme: 'dark' });
  state = change(state, 'src-settings', {
    kind: 'focus-settings',
    settings: { sound: false, destination: 'mini' },
  });
  state = change(state, 'src-preset', {
    kind: 'save-preset',
    preset: presetB,
    replace: false,
  });
  return state;
}

describe('restore transaction', () => {
  it('replaces destination state on first restore, supports undo-restore, and allows discard-undo', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());

    const restored = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming, confirm: true },
      begin + 1_000,
    );

    expect(restored.data).toEqual(incoming.data);
    expect(restored.settings).toEqual(incoming.settings);
    expect(restored.presets).toEqual(incoming.presets);
    expect(typeof restored.undo?.id).toBe('string');
    expect(restored.undo!.id.length).toBeGreaterThan(0);

    const undone = change(
      restored,
      'undo-1',
      { kind: 'undo-restore', id: restored.undo!.id, confirm: true },
      begin + 2_000,
    );
    expect(undone.data).toEqual(dest.data);
    expect(undone.settings).toEqual(dest.settings);
    expect(undone.presets).toEqual(dest.presets);
    expect(undone.undo).toBeUndefined();

    const discarded = change(
      restored,
      'discard-1',
      { kind: 'discard-undo', id: restored.undo!.id, confirm: true },
      begin + 2_000,
    );
    expect(discarded.data).toEqual(incoming.data);
    expect(discarded.undo).toBeUndefined();
    expect(
      planProfileMutation(discarded, {
        token: 'undo-after-discard',
        expected: discarded.stamp,
        nowMs: begin + 3_000,
        command: { kind: 'undo-restore', id: restored.undo!.id, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('refuses stale expected stamps for restore, undo-restore, and discard-undo', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());
    const restored = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming, confirm: true },
      begin + 1_000,
    );
    const undoId = restored.undo!.id;

    expect(
      planProfileMutation(restored, {
        token: 'stale-restore',
        expected: dest.stamp,
        nowMs: begin + 2_000,
        command: { kind: 'restore', incoming, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'stale' });

    expect(
      planProfileMutation(restored, {
        token: 'stale-undo',
        expected: dest.stamp,
        nowMs: begin + 2_000,
        command: { kind: 'undo-restore', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'stale' });

    expect(
      planProfileMutation(restored, {
        token: 'stale-discard',
        expected: dest.stamp,
        nowMs: begin + 2_000,
        command: { kind: 'discard-undo', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'stale' });
  });

  it('bumps stamp epoch on restore and undo-restore', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());

    const restored = change(
      dest,
      'restore-epoch',
      { kind: 'restore', incoming, confirm: true },
      begin + 1_000,
    );
    expect(restored.stamp).toEqual({
      profile: dest.stamp.profile,
      epoch: dest.stamp.epoch + 1,
      revision: 0,
    });

    const undone = change(
      restored,
      'undo-epoch',
      { kind: 'undo-restore', id: restored.undo!.id, confirm: true },
      begin + 2_000,
    );
    expect(undone.stamp).toEqual({
      profile: dest.stamp.profile,
      epoch: restored.stamp.epoch + 1,
      revision: 0,
    });
  });

  it('persists one durable Undo across reload and replaces prior Undo on a second restore', () => {
    const dest = buildDestination();
    const incoming1 = makeBackup(buildSource('device-b'));
    const restored1 = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming: incoming1, confirm: true },
      begin + 1_000,
    );

    const reloaded = JSON.parse(JSON.stringify(restored1)) as ProfileState;
    expect(isProfileState(reloaded)).toBe(true);
    expect(reloaded.undo?.id).toBe(restored1.undo?.id);

    const undoneAfterReload = change(
      reloaded,
      'undo-after-reload',
      { kind: 'undo-restore', id: reloaded.undo!.id, confirm: true },
      begin + 2_000,
    );
    expect(undoneAfterReload.data).toEqual(dest.data);
    expect(undoneAfterReload.undo).toBeUndefined();

    let source2 = initialProfile('device-c')!;
    source2 = change(source2, 'src2-session', { kind: 'add-session', session: sessionC });
    const incoming2 = makeBackup(source2);
    const restored2 = change(
      reloaded,
      'restore-2',
      { kind: 'restore', incoming: incoming2, confirm: true },
      begin + 3_000,
    );

    expect(restored2.undo?.id).toBeDefined();
    expect(restored2.undo?.id).not.toBe(reloaded.undo?.id);
    expect(
      planProfileMutation(restored2, {
        token: 'undo-old-id',
        expected: restored2.stamp,
        nowMs: begin + 4_000,
        command: { kind: 'undo-restore', id: reloaded.undo!.id, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const undone2 = change(
      restored2,
      'undo-second',
      { kind: 'undo-restore', id: restored2.undo!.id, confirm: true },
      begin + 4_000,
    );
    expect(undone2.data).toEqual(reloaded.data);
  });

  it('enforces a seven-day exclusive window for undo-restore', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());
    const createdAt = begin + 1_000;
    const restored = change(
      dest,
      'restore-window',
      { kind: 'restore', incoming, confirm: true },
      createdAt,
    );
    const undoId = restored.undo!.id;

    const justBeforeExpiry = planProfileMutation(restored, {
      token: 'undo-before-7d',
      expected: restored.stamp,
      nowMs: createdAt + SEVEN_DAYS_MS - 1,
      command: { kind: 'undo-restore', id: undoId, confirm: true },
    });
    expect(justBeforeExpiry.kind).toBe('put');

    expect(
      planProfileMutation(restored, {
        token: 'undo-at-7d',
        expected: restored.stamp,
        nowMs: createdAt + SEVEN_DAYS_MS,
        command: { kind: 'undo-restore', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(
      planProfileMutation(restored, {
        token: 'undo-after-7d',
        expected: restored.stamp,
        nowMs: createdAt + SEVEN_DAYS_MS + 1_000,
        command: { kind: 'undo-restore', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('blocks undo-restore before the undo creation timestamp', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());
    const createdAt = begin + 10_000;
    const restored = change(
      dest,
      'restore-created',
      { kind: 'restore', incoming, confirm: true },
      createdAt,
    );

    expect(
      planProfileMutation(restored, {
        token: 'undo-too-early',
        expected: restored.stamp,
        nowMs: createdAt - 1,
        command: { kind: 'undo-restore', id: restored.undo!.id, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('invalidates active Undo on later study edits', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());
    const restored = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming, confirm: true },
      begin + 1_000,
    );
    const undoId = restored.undo!.id;

    const edited = change(
      restored,
      'later-study-edit',
      { kind: 'add-session', session: sessionC },
      begin + 2_000,
    );
    expect(edited.undo).toBeUndefined();

    expect(
      planProfileMutation(edited, {
        token: 'undo-after-edit',
        expected: edited.stamp,
        nowMs: begin + 3_000,
        command: { kind: 'undo-restore', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('retains prior Undo when a second restore fails', () => {
    let dest = buildDestination();
    dest = change(dest, 'dest-start', {
      kind: 'start-focus',
      id: 'run-conflict',
      epochMs: begin,
      config: { mode: 'countdown', minutes: 25 },
      subject: 'Maths',
      topic: 'Algebra',
    });
    dest = change(dest, 'dest-finish', {
      kind: 'advance-focus',
      id: 'run-conflict',
      revision: 0,
      action: { type: 'tick' },
      reading: { kind: 'recovery', epochMs: begin + 30 * 60_000 },
    });

    const incoming1 = makeBackup(buildSource('device-b'));
    const restored = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming: incoming1, confirm: true },
      begin + 1_000,
    );
    const firstUndoId = restored.undo!.id;

    let conflictingSource = buildSource('device-c');
    conflictingSource = change(conflictingSource, 'src-start', {
      kind: 'start-focus',
      id: 'run-conflict',
      epochMs: begin,
      config: { mode: 'countdown', minutes: 25 },
      subject: 'Science',
      topic: 'Physics',
    });
    conflictingSource = change(conflictingSource, 'src-finish', {
      kind: 'advance-focus',
      id: 'run-conflict',
      revision: 0,
      action: { type: 'tick' },
      reading: { kind: 'recovery', epochMs: begin + 30 * 60_000 },
    });
    const conflictingIncoming = makeBackup(conflictingSource);

    expect(
      planProfileMutation(restored, {
        token: 'restore-2-fail',
        expected: restored.stamp,
        nowMs: begin + 2_000,
        command: { kind: 'restore', incoming: conflictingIncoming, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(restored.undo?.id).toBe(firstUndoId);
    const undone = change(
      restored,
      'undo-after-failed-restore',
      { kind: 'undo-restore', id: firstUndoId, confirm: true },
      begin + 3_000,
    );
    expect(undone.data).toEqual(dest.data);
  });

  it('clears active Undo on explicit profile reset', () => {
    const dest = buildDestination();
    const incoming = makeBackup(buildSource());
    const restored = change(
      dest,
      'restore-1',
      { kind: 'restore', incoming, confirm: true },
      begin + 1_000,
    );
    const undoId = restored.undo!.id;

    const reset = change(
      restored,
      'reset-1',
      { kind: 'reset', confirmation: 'clear-entire-profile' },
      begin + 2_000,
    );
    expect(reset.undo).toBeUndefined();

    expect(
      planProfileMutation(reset, {
        token: 'undo-after-reset',
        expected: reset.stamp,
        nowMs: begin + 3_000,
        command: { kind: 'undo-restore', id: undoId, confirm: true },
      }),
    ).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });
});
