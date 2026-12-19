import { isStudyDate } from './calendar';
import { validFocusConfig, validPomodoroTiming, type FocusConfig, type FocusRun, type PomodoroTiming } from './focusTimer';
import { whole } from './session';

const MINUTE = 60_000;
// Tally uses four-digit calendar date keys. Keep timestamps and arithmetic
// within a representable range, without imposing a study-session cap on timers.
const MAX_EPOCH = Date.UTC(9999, 11, 31, 23, 59, 59, 999);
const RUN_FIELDS = ['id', 'revision', 'config', 'phase', 'topic', 'completed', 'nextRoundTiming', 'checkElapsed'];
const PHASE_FIELDS = ['kind', 'round', 'durationMs', 'startedAt', 'accumulatedMs', 'resumedAt'];
const TIMING_FIELDS = ['focusMinutes', 'shortBreakMinutes', 'longBreakMinutes', 'rounds'];
const ROUND_FIELDS = ['round', 'activeMs', 'endedAt', 'studyDate', 'provenance', 'unfinished', 'subject', 'topic'];

function sameFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Reflect.ownKeys(value).length === fields.length && fields.every((field) => {
    const property = Object.getOwnPropertyDescriptor(value, field);
    return property?.enumerable === true && Object.hasOwn(property, 'value');
  });
}

function boundedWhole(value: unknown, max = MAX_EPOCH): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
}

function validTime(value: unknown): value is number | null {
  return value === null || boundedWhole(value);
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

function hasCompletedRounds(value: unknown, count: number): boolean {
  if (!Array.isArray(value) || value.length !== count || Reflect.ownKeys(value).length !== count + 1) return false;
  return Array.from({ length: count }, (_, index) => index).every((index) => {
    const property = Object.getOwnPropertyDescriptor(value, index.toString());
    if (!property?.enumerable || !Object.hasOwn(property, 'value')) return false;
    const round: unknown = property.value;
    return sameFields(round, ROUND_FIELDS)
      && round.round === index + 1
      // Completed FocusRun phases always reached their configured deadline. An
      // unfinished round only exists in the separate, unvalidated review shape.
      && whole(round.activeMs, 120 * MINUTE) && round.activeMs % MINUTE === 0
      && boundedWhole(round.endedAt) && isStudyDate(round.studyDate)
      && (round.provenance === 'observed' || round.provenance === 'completed-while-away' || round.provenance === 'recovered')
      && round.unfinished === false && typeof round.subject === 'string' && typeof round.topic === 'string';
  });
}

/**
 * Exact current FocusRun predicate for a previously supported serialization.
 * This does not recognise a database envelope, timer anchor, review, reset, or
 * a later schema. It neither changes input nor makes a run live. Keep a failed
 * read or unsupported value visible for recovery instead of replacing it.
 */
export function isFocusRun(value: unknown): value is FocusRun {
  try {
    if (!sameFields(value, RUN_FIELDS) || typeof value.id !== 'string' || !value.id.length
      || !boundedWhole(value.revision, Number.MAX_SAFE_INTEGER - 1)
      || typeof value.checkElapsed !== 'boolean' || !isConfig(value.config)
      || !sameFields(value.topic, ['subject', 'topic'])
      || typeof value.topic.subject !== 'string' || typeof value.topic.topic !== 'string'
      || !sameFields(value.phase, PHASE_FIELDS)) return false;

    const { config, nextRoundTiming, phase } = value;
    const { kind, round, durationMs, startedAt, resumedAt, accumulatedMs } = phase;
    if (!whole(round, 12) || !validTime(startedAt) || !validTime(resumedAt)
      || !boundedWhole(accumulatedMs)) return false;
    // After a wall-clock correction resumedAt can precede startedAt. Only the
    // structural nullability of a waiting phase constrains these readings.
    if (startedAt === null && (resumedAt !== null || accumulatedMs !== 0)) return false;

    if (config.mode !== 'pomodoro') {
      const duration = config.mode === 'stopwatch' ? null : config.minutes * MINUTE;
      return startedAt !== null && kind === 'focus' && round === 1 && durationMs === duration
        && (duration === null || accumulatedMs < duration) && nextRoundTiming === null
        && hasCompletedRounds(value.completed, 0);
    }

    if (round > config.timing.rounds) return false;
    const waiting = startedAt === null;
    if (nextRoundTiming !== null) {
      const next = kind === 'focus' && waiting ? round : round + 1;
      if (kind === 'long-break' || next > config.timing.rounds || !isTiming(nextRoundTiming)
        || nextRoundTiming.rounds < next) return false;
    }

    let minutes: number;
    switch (kind) {
      case 'focus': {
        if (waiting && round === 1) return false;
        minutes = waiting && nextRoundTiming !== null ? nextRoundTiming.focusMinutes : config.timing.focusMinutes;
        break;
      }
      case 'short-break':
        if (round >= config.timing.rounds) return false;
        minutes = config.timing.shortBreakMinutes;
        break;
      case 'long-break':
        if (round !== config.timing.rounds) return false;
        minutes = config.timing.longBreakMinutes;
        break;
      default: return false;
    }
    return durationMs === minutes * MINUTE && accumulatedMs < durationMs
      && hasCompletedRounds(value.completed, kind === 'focus' ? round - 1 : round);
  } catch {
    return false;
  }
}
