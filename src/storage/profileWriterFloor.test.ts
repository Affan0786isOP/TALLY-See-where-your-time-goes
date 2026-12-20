import { describe, expect, it } from 'vitest';
import { prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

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

  it('rejects a newer minimum writer and a floor without Undo', () => {
    expect(isProfileState({ ...restore(), minWriter: '1.5' })).toBe(false);
    expect(isProfileState({ ...initialProfile('device')!, minWriter: '1.4' })).toBe(false);
  });
});
