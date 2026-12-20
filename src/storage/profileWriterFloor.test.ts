import { describe, expect, it } from 'vitest';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isPortableProjection, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const nowMs = Date.UTC(2026, 11, 19, 10);

function change(state: ProfileState, command: ProfileCommand) {
  const result = planProfileMutation(state, { command, expected: state.stamp, token: command.kind, nowMs });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

function restore() {
  const incoming = initialProfile('portable')!;
  incoming.data.goalMinutes = 300;
  return change(initialProfile('device')!, { kind: 'restore', incoming, confirm: true });
}

describe('minimum writer during profile Undo', () => {
  it('requires 1.4 for new restores and retains the floor when recording a backup start', () => {
    const restored = restore();
    expect(restored.undo).toBeDefined();
    expect(restored.minWriter).toBe('1.4');
    const started = change(restored, { kind: 'backup-start', timeMs: nowMs });
    expect(started.undo).toEqual(restored.undo);
    expect(started.minWriter).toBe('1.4');
    const backup = prepareProfileBackup(started, new Date(nowMs));
    if (!backup) throw new Error('Expected a portable backup');
    expect(backup.text).not.toContain('"minWriter"');
    expect(JSON.parse(backup.text).data).toEqual(started.data);
  });

  it.each([
    { kind: 'discard-undo', id: 'restore', confirm: true },
    { kind: 'undo-restore', id: 'restore', confirm: true },
    { kind: 'reset', confirmation: 'clear-entire-profile' },
    { kind: 'set-goal', minutes: 480 },
  ] satisfies ProfileCommand[])('removes the floor with Undo on $kind', command => {
    const restored = restore();
    expect(restored.minWriter).toBe('1.4');
    const next = change(restored, command);
    expect(next).not.toHaveProperty('undo');
    expect(next).not.toHaveProperty('minWriter');
  });

  it('accepts an older Undo snapshot without a minimum writer', () => {
    const legacy = restore();
    delete legacy.minWriter;
    expect(isProfileState(legacy)).toBe(true);
    const previous = legacy.undo!.previous;
    const undone = change(legacy, { kind: 'undo-restore', id: legacy.undo!.id, confirm: true });
    expect(undone.data).toEqual(previous.data);
  });

  it('rejects a writer floor on an initial profile without Undo', () => {
    expect(isProfileState({ ...initialProfile('device')!, minWriter: '1.4' })).toBe(false);
  });

  it.each(['1.5', '1.4.0', 1.4, null])('rejects an unsupported writer marker %j on a protected row', minWriter => {
    const invalid = Object.assign(restore(), { minWriter });
    expect(isProfileState(invalid)).toBe(false);
    expect(prepareProfileBackup(invalid, new Date(nowMs))).toBeNull();
  });

  it.each(['1.4', '1.5', 1.4, null])('rejects writer marker %j in backups, restore inputs and Undo snapshots', minWriter => {
    const current = restore();
    const backup = prepareProfileBackup(current, new Date(nowMs))!;
    const envelope = JSON.parse(backup.text);
    const inspect = (value: unknown) => inspectProfileBackup(new TextEncoder().encode(JSON.stringify(value))).kind;
    expect(inspect(envelope)).toBe('validated');
    expect(inspect({ ...envelope, minWriter })).toBe('invalid-envelope');

    const incoming = Object.assign(initialProfile('portable')!, { minWriter });
    expect(isPortableProjection(incoming)).toBe(false);
    expect(planProfileMutation(current, {
      command: { kind: 'restore', incoming, confirm: true }, expected: current.stamp, token: 'second', nowMs,
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const slot = current.undo!;
    Object.assign(slot.previous, { minWriter });
    expect(isProfileState(current)).toBe(false);
    expect(planProfileMutation(current, {
      command: { kind: 'undo-restore', id: slot.id, confirm: true }, expected: current.stamp, token: 'undo', nowMs,
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it.each([true, false])('protects Undo during a backup snooze and clears protection on reset (legacy: %s)', legacy => {
    const current = restore();
    if (legacy) delete current.minWriter;
    current.activity = {
      baselineMs: nowMs - 31 * 86_400_000, enabled: true, started: true, newSessions: 10, snoozeUntilMs: null,
    };
    expect(isProfileState(current)).toBe(true);
    const untilMs = nowMs + 86_400_000;
    const snoozed = change(current, { kind: 'backup-snooze', untilMs });
    expect(snoozed.activity?.snoozeUntilMs).toBe(untilMs);
    expect(snoozed.undo).toEqual(current.undo);
    expect(snoozed.minWriter).toBe('1.4');
    const reset = change(snoozed, { kind: 'reset', confirmation: 'clear-entire-profile' });
    expect(reset).not.toHaveProperty('activity');
    expect(reset).not.toHaveProperty('undo');
    expect(reset).not.toHaveProperty('minWriter');
    expect(isProfileState({ ...reset, minWriter: '1.4' })).toBe(false);
    expect(isProfileState({ ...reset, minWriter: '1.5' })).toBe(false);
  });
});
