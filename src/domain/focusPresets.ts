import { normalizeSubject } from './entry';
import {
  POMODORO_PRESETS,
  validFocusConfig,
  validPomodoroTiming,
  type FocusConfig,
  type PomodoroTiming,
} from './focusTimer';
import { whole } from './session';

export const MAX_PINNED_PRESETS = 3;
export const BUILTIN_ROUTINES: readonly { id: string; name: string; timing: PomodoroTiming }[] = [
  { id: 'builtin:classic', name: 'Classic', timing: POMODORO_PRESETS.classic },
  { id: 'builtin:deep', name: 'Deep work', timing: POMODORO_PRESETS.deepWork },
  { id: 'builtin:quick', name: 'Quick revision', timing: POMODORO_PRESETS.quickRevision },
];
const builtinIds = new Set(BUILTIN_ROUTINES.map(routine => routine.id));
const MAX_LABEL_LENGTH = 60;

const PRESET_FIELDS = ['id', 'name', 'config', 'subject'] as const;
const PRESETS_FIELDS = ['items', 'pins'] as const;
const TIMING_FIELDS = ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'rounds'] as const;

export interface FocusPreset {
  id: string;
  name: string;
  config: FocusConfig;
  subject: string;
}

export interface FocusPresets {
  items: readonly FocusPreset[];
  pins: readonly string[];
}

export type PresetCommand =
  | { kind: 'save-preset'; preset: FocusPreset; replace: boolean }
  | { kind: 'delete-preset'; id: string }
  | { kind: 'pin-preset'; id: string; replaceId?: string }
  | { kind: 'unpin-preset'; id: string };

function sameFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Reflect.ownKeys(value).length === fields.length && fields.every((field) => {
    const property = Object.getOwnPropertyDescriptor(value, field);
    return property?.enumerable === true && Object.hasOwn(property, 'value');
  });
}

function isStrictArray(value: unknown): value is readonly unknown[] {
  if (!Array.isArray(value) || Reflect.ownKeys(value).length !== value.length + 1) return false;
  return Array.from({ length: value.length }, (_, index) => index).every((index) => {
    const property = Object.getOwnPropertyDescriptor(value, index.toString());
    return property?.enumerable === true && Object.hasOwn(property, 'value');
  });
}

function isTiming(value: unknown): value is PomodoroTiming {
  return sameFields(value, TIMING_FIELDS) && validPomodoroTiming(value as unknown as PomodoroTiming);
}

function isConfig(value: unknown): value is FocusConfig {
  if (sameFields(value, ['mode'])) return value.mode === 'stopwatch';
  if (sameFields(value, ['mode', 'minutes'])) {
    return value.mode === 'countdown' && whole(value.minutes, 240);
  }
  return sameFields(value, ['mode', 'timing', 'transitions']) && value.mode === 'pomodoro'
    && isTiming(value.timing) && validFocusConfig(value as unknown as FocusConfig);
}

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function isValidName(value: unknown): value is string {
  return typeof value === 'string' && value === normalizeSubject(value)
    && whole([...value].length, MAX_LABEL_LENGTH);
}

function isValidSubject(value: unknown): value is string {
  return typeof value === 'string' && value === normalizeSubject(value)
    && [...value].length <= MAX_LABEL_LENGTH;
}

function isFocusPreset(value: unknown): value is FocusPreset {
  return sameFields(value, PRESET_FIELDS)
    && isValidId(value.id)
    && isValidName(value.name)
    && isConfig(value.config)
    && isValidSubject(value.subject);
}

function cloneConfig(config: FocusConfig): FocusConfig {
  return config.mode === 'pomodoro'
    ? { ...config, timing: { ...config.timing } }
    : { ...config };
}

/**
 * Exact predicate for persisted FocusPresets state.
 * Rejects extra keys, accessors, duplicate IDs, >3 pins, or dangling pins.
 */
export function isFocusPresets(value: unknown): value is FocusPresets {
  try {
    if (!sameFields(value, PRESETS_FIELDS)
      || !isStrictArray(value.items)
      || !isStrictArray(value.pins)
      || value.pins.length > MAX_PINNED_PRESETS) {
      return false;
    }

    const ids = new Set<string>();
    for (const item of value.items) {
      if (!isFocusPreset(item) || ids.has(item.id)) return false;
      ids.add(item.id);
    }

    const pinned = new Set<string>();
    for (const pin of value.pins) {
      if (typeof pin !== 'string' || (!ids.has(pin) && !builtinIds.has(pin)) || pinned.has(pin)) return false;
      pinned.add(pin);
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Pure transition for custom preset CRUD and pin/unpin with explicit replacement at 3.
 * Returns null if the current state or command is invalid or inapplicable.
 */
export function changePresets(current: FocusPresets, command: PresetCommand): FocusPresets | null {
  if (!isFocusPresets(current) || typeof command !== 'object' || command === null) return null;

  switch (command.kind) {
    case 'save-preset': {
      if (typeof command.replace !== 'boolean'
        || !sameFields(command.preset, PRESET_FIELDS)
        || !isValidId(command.preset.id)
        || !isConfig(command.preset.config)
        || typeof command.preset.name !== 'string'
        || typeof command.preset.subject !== 'string') {
        return null;
      }

      const name = normalizeSubject(command.preset.name);
      const subject = normalizeSubject(command.preset.subject);
      if (!whole([...name].length, MAX_LABEL_LENGTH) || [...subject].length > MAX_LABEL_LENGTH) {
        return null;
      }

      const normalized: FocusPreset = {
        id: command.preset.id,
        name,
        config: cloneConfig(command.preset.config),
        subject,
      };

      const index = current.items.findIndex((item) => item.id === normalized.id);
      if (command.replace) {
        if (index === -1) return null;
        return {
          items: current.items.map((item, i) => (i === index ? normalized : item)),
          pins: [...current.pins],
        };
      }

      // Existing custom IDs remain editable, but new items cannot shadow a built-in.
      if (index !== -1 || builtinIds.has(normalized.id)) return null;
      return {
        items: [...current.items, normalized],
        pins: [...current.pins],
      };
    }

    case 'delete-preset': {
      if (!isValidId(command.id) || !current.items.some((item) => item.id === command.id)) {
        return null;
      }
      return {
        items: current.items.filter((item) => item.id !== command.id),
        pins: current.pins.filter((pin) => pin !== command.id),
      };
    }

    case 'pin-preset': {
      if (!isValidId(command.id)
        || (!builtinIds.has(command.id) && !current.items.some((item) => item.id === command.id))
        || current.pins.includes(command.id)) {
        return null;
      }

      if (current.pins.length < MAX_PINNED_PRESETS) {
        if (command.replaceId !== undefined) return null;
        return {
          items: [...current.items],
          pins: [...current.pins, command.id],
        };
      }

      if (typeof command.replaceId !== 'string' || !current.pins.includes(command.replaceId)) {
        return null;
      }
      return {
        items: [...current.items],
        pins: current.pins.map((pin) => (pin === command.replaceId ? command.id : pin)),
      };
    }

    case 'unpin-preset': {
      if (!isValidId(command.id) || !current.pins.includes(command.id)) return null;
      return {
        items: [...current.items],
        pins: current.pins.filter((pin) => pin !== command.id),
      };
    }

    default:
      return null;
  }
}
