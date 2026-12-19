import { describe, expect, it } from 'vitest';
import { POMODORO_PRESETS } from './focusTimer';
import {
  changePresets,
  isFocusPresets,
  type FocusPreset,
  type FocusPresets,
  type PresetCommand,
} from './focusPresets';

const empty: FocusPresets = { items: [], pins: [] };

const makePreset = (id: string, overrides: Partial<FocusPreset> = {}): FocusPreset => ({
  id,
  name: `Preset ${id}`,
  config: { mode: 'countdown', minutes: 25 },
  subject: 'Maths',
  ...overrides,
});

const apply = (state: FocusPresets, command: PresetCommand): FocusPresets => {
  const next = changePresets(state, command);
  if (!next) throw new Error(`Expected valid transition for ${command.kind}`);
  return next;
};

describe('isFocusPresets', () => {
  it('accepts valid empty and populated preset collections across all modes', () => {
    const valid: FocusPresets = {
      items: [
        makePreset('p1', { config: { mode: 'countdown', minutes: 45 }, subject: '' }),
        makePreset('p2', { config: { mode: 'stopwatch' }, subject: 'Physics' }),
        makePreset('p3', {
          config: { mode: 'pomodoro', timing: POMODORO_PRESETS.classic, transitions: 'auto-breaks' },
        }),
      ],
      pins: ['p1', 'p3'],
    };
    expect(isFocusPresets(empty)).toBe(true);
    expect(isFocusPresets(JSON.parse(JSON.stringify(valid)))).toBe(true);
  });

  it('rejects extra keys, non-plain prototypes, accessors, sparse arrays, and invalid configs', () => {
    expect(isFocusPresets(null)).toBe(false);
    expect(isFocusPresets({ items: [], pins: [], extra: 1 })).toBe(false);

    const withGetter = { items: [] };
    Object.defineProperty(withGetter, 'pins', { enumerable: true, get: () => [] });
    expect(isFocusPresets(withGetter)).toBe(false);

    const proto = Object.assign(Object.create({ extra: true }), { items: [], pins: [] });
    expect(isFocusPresets(proto)).toBe(false);

    // eslint-disable-next-line no-sparse-arrays
    expect(isFocusPresets({ items: [,], pins: [] })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('bad', { config: { mode: 'countdown', minutes: 241 } })],
      pins: [],
    })).toBe(false);
  });

  it('rejects duplicate IDs, unnormalized names/subjects, >3 pins, duplicate pins, and dangling pins', () => {
    expect(isFocusPresets({
      items: [makePreset('p1'), makePreset('p1')],
      pins: [],
    })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('p1', { name: '  Spaced  ' })],
      pins: [],
    })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('p1', { subject: '  Maths ' })],
      pins: [],
    })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('p1'), makePreset('p2'), makePreset('p3'), makePreset('p4')],
      pins: ['p1', 'p2', 'p3', 'p4'],
    })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('p1')],
      pins: ['p1', 'p1'],
    })).toBe(false);

    expect(isFocusPresets({
      items: [makePreset('p1')],
      pins: ['missing'],
    })).toBe(false);
  });
});

describe('changePresets', () => {
  it('creates, updates, and deletes custom presets without mutating inputs', () => {
    const p1 = makePreset('p1', { name: '  Morning   Focus ', subject: '  Biology  ' });
    const created = apply(empty, { kind: 'save-preset', preset: p1, replace: false });
    expect(empty.items).toHaveLength(0);
    expect(created.items).toEqual([{ ...p1, name: 'Morning Focus', subject: 'Biology' }]);

    expect(changePresets(created, { kind: 'save-preset', preset: p1, replace: false })).toBeNull();
    expect(changePresets(created, { kind: 'save-preset', preset: makePreset('p2'), replace: true })).toBeNull();

    const updated = apply(created, {
      kind: 'save-preset',
      preset: makePreset('p1', { name: 'Evening Focus', config: { mode: 'stopwatch' }, subject: '' }),
      replace: true,
    });
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0]?.name).toBe('Evening Focus');

    const pinned = apply(updated, { kind: 'pin-preset', id: 'p1' });
    const deleted = apply(pinned, { kind: 'delete-preset', id: 'p1' });
    expect(deleted).toEqual(empty);
    expect(changePresets(deleted, { kind: 'delete-preset', id: 'p1' })).toBeNull();
  });

  it('pins up to 3 presets, requires explicit replacement at 3, and keeps preset on unpin', () => {
    let state: FocusPresets = {
      items: [makePreset('p1'), makePreset('p2'), makePreset('p3'), makePreset('p4')],
      pins: [],
    };
    state = apply(state, { kind: 'pin-preset', id: 'p1' });
    state = apply(state, { kind: 'pin-preset', id: 'p2' });
    expect(changePresets(state, { kind: 'pin-preset', id: 'p3', replaceId: 'p1' })).toBeNull();

    state = apply(state, { kind: 'pin-preset', id: 'p3' });
    expect(state.pins).toEqual(['p1', 'p2', 'p3']);

    // At 3 pins, pinning a 4th without explicit replaceId or with invalid replaceId fails.
    expect(changePresets(state, { kind: 'pin-preset', id: 'p4' })).toBeNull();
    expect(changePresets(state, { kind: 'pin-preset', id: 'p4', replaceId: 'p4' })).toBeNull();
    expect(changePresets(state, { kind: 'pin-preset', id: 'p1', replaceId: 'p2' })).toBeNull();

    const replaced = apply(state, { kind: 'pin-preset', id: 'p4', replaceId: 'p2' });
    expect(replaced.pins).toEqual(['p1', 'p4', 'p3']);

    const unpinned = apply(replaced, { kind: 'unpin-preset', id: 'p4' });
    expect(unpinned.pins).toEqual(['p1', 'p3']);
    expect(unpinned.items).toHaveLength(4);
    expect(changePresets(unpinned, { kind: 'unpin-preset', id: 'p4' })).toBeNull();
  });
});
