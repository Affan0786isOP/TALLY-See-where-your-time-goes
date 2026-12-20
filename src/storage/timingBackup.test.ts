import { expect, it } from 'vitest';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const nowMs = Date.UTC(2026, 11, 20);
const timing = { focusMinutes: 37, shortBreakMinutes: 6, longBreakMinutes: 18, rounds: 5 };

function apply(state: ProfileState, command: ProfileCommand) {
  const token = `${command.kind}-${state.stamp.epoch}-${state.stamp.revision}`;
  const result = planProfileMutation(state, { expected: state.stamp, token, command, nowMs });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

function backup(savedTiming: boolean) {
  const pinned = apply(initialProfile('source')!, { kind: 'pin-preset', id: 'builtin:quick' });
  const source = apply(pinned, { kind: 'pin-preset', id: 'builtin:classic' });
  const state = savedTiming ? apply(source, {
    kind: 'focus-settings', settings: { sound: true, destination: 'mini', transitions: 'manual', timing },
  }) : source;
  const file = prepareProfileBackup(state, new Date(nowMs));
  if (!file) throw new Error('Backup preparation failed');
  return file.text;
}

it.each([true, false])('restores built-in pins in order and undoes the restore with saved timing %s', savedTiming => {
  const result = inspectProfileBackup(new TextEncoder().encode(backup(savedTiming)));
  if (result.kind !== 'validated') throw new Error(result.kind);
  const destination = apply(initialProfile('destination')!, { kind: 'pin-preset', id: 'builtin:deep' });
  const before = apply(destination, {
    kind: 'focus-settings', settings: { sound: false, destination: 'focus', timing: { ...timing, rounds: 2 } },
  });
  const restored = apply(before, { kind: 'restore', incoming: result.profile, confirm: true });
  expect(restored.presets).toEqual({ items: [], pins: ['builtin:quick', 'builtin:classic'] });
  expect(restored.settings).toEqual(savedTiming
    ? { sound: true, destination: 'mini', transitions: 'manual', timing } : undefined);
  const undone = apply(restored, { kind: 'undo-restore', id: restored.undo!.id, confirm: true });
  expect(undone.presets).toEqual(before.presets);
  expect(undone.settings).toEqual(before.settings);
  expect(undone.undo).toBeUndefined();
});

it.each([
  { invalid: null },
  { invalid: { ...timing, rounds: 0 } },
  { invalid: { ...timing, shortBreakMinutes: '6' } },
  { invalid: { ...timing, focusMinutes: undefined } },
  { invalid: { ...timing, unknown: true } },
])('rejects malformed or unknown saved timing fields ($invalid)', ({ invalid }) => {
  const envelope = JSON.parse(backup(true));
  envelope.focus.settings.preferences.timing = invalid;
  const result = inspectProfileBackup(new TextEncoder().encode(JSON.stringify(envelope)));
  expect(result.kind).toBe('invalid-profile');
});
