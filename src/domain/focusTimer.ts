import { toDateKey } from './calendar';
import { normalizeSubject, subjectKey } from './entry';
import { whole } from './session';

const MINUTE = 60_000;
const CLOCK_DRIFT = 2 * MINUTE;

export const DEFAULT_COUNTDOWN_MINUTES = 25;
export const POMODORO_PRESETS = {
  classic: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
  deepWork: { focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20, rounds: 3 },
  quickRevision: { focusMinutes: 15, shortBreakMinutes: 3, longBreakMinutes: 10, rounds: 4 },
} as const satisfies Record<string, PomodoroTiming>;

export interface PomodoroTiming {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  rounds: number;
}

export type PomodoroTransitions = 'manual' | 'auto-breaks' | 'fully-automatic';
export type FocusConfig = { mode: 'countdown'; minutes: number }
  | { mode: 'stopwatch' }
  | { mode: 'pomodoro'; timing: PomodoroTiming; transitions: PomodoroTransitions };

interface Topic {
  subject: string;
  topic: string;
}

type PhaseKind = 'focus' | 'short-break' | 'long-break';

interface FocusPhase {
  kind: PhaseKind;
  round: number;
  durationMs: number | null;
  startedAt: number | null;
  accumulatedMs: number;
  // null for both paused and manual-waiting states, distinguished by startedAt.
  resumedAt: number | null;
}

export interface FocusRound extends Topic {
  round: number;
  activeMs: number;
  endedAt: number;
  studyDate: string;
  provenance: 'observed' | 'completed-while-away' | 'recovered';
  unfinished: boolean;
}

export interface FocusRun {
  id: string;
  revision: number;
  config: FocusConfig;
  phase: FocusPhase;
  topic: Topic;
  completed: readonly FocusRound[];
  nextRoundTiming: PomodoroTiming | null;
  checkElapsed: boolean;
}

export interface FocusReview {
  runId: string;
  rounds: readonly FocusRound[];
  checkElapsed: boolean;
}

/** A tab-local reading; never serialize this monotonic anchor with the run. */
export interface FocusClockAnchor {
  id: string;
  revision: number;
  epochMs: number;
  monotonicMs: number;
  activeMs: number;
}

interface FocusTime {
  epochMs: number;
  /** Sticky tab-local time warning; keep until the affected phase is reconciled. */
  checkElapsed?: boolean;
  dateAt?: (epochMs: number) => string;
}

export type FocusReading = FocusTime & (
  { kind: 'visible'; monotonicMs: number; anchor: FocusClockAnchor }
  | { kind: 'recovery'; awaySinceEpochMs?: number; lastKnownActiveMs?: number }
);

export type FocusAction = { type: 'tick' | 'pause' | 'resume' | 'finish' | 'start-phase' | 'skip-break' }
  | { type: 'edit-topic'; subject: string; topic: string }
  | { type: 'set-transitions'; transitions: PomodoroTransitions }
  | { type: 'apply-next-round'; timing: PomodoroTiming };

export type FocusTransition =
  { kind: 'unchanged'; run: FocusRun; reason: 'stale' | 'not-applicable' }
  | { kind: 'updated'; run: FocusRun; carriedAction: boolean }
  | { kind: 'review'; review: FocusReview; carriedAction: boolean };

export function validPomodoroTiming(timing: PomodoroTiming): boolean {
  return whole(timing.focusMinutes, 120) && whole(timing.shortBreakMinutes, 60)
    && whole(timing.longBreakMinutes, 60) && whole(timing.rounds, 12);
}

export function validTransitions(transitions: unknown): transitions is PomodoroTransitions {
  return transitions === 'manual' || transitions === 'auto-breaks' || transitions === 'fully-automatic';
}

export function validFocusConfig(config: FocusConfig): boolean {
  switch (config.mode) {
    case 'countdown': return whole(config.minutes, 240);
    case 'stopwatch': return true;
    case 'pomodoro': return validPomodoroTiming(config.timing) && validTransitions(config.transitions);
    default: return false;
  }
}

export function estimateFocusCycle(timing: PomodoroTiming, startEpochMs: number) {
  if (!validPomodoroTiming(timing) || !Number.isSafeInteger(startEpochMs) || startEpochMs < 0) {
    throw new RangeError('Invalid Pomodoro estimate.');
  }
  const focusMinutes = timing.focusMinutes * timing.rounds;
  const breakMinutes = timing.shortBreakMinutes * (timing.rounds - 1) + timing.longBreakMinutes;
  return { focusMinutes, breakMinutes, finishEpochMs: startEpochMs + MINUTE * (focusMinutes + breakMinutes) };
}

function focusDuration(config: FocusConfig): number | null {
  switch (config.mode) {
    case 'countdown': return config.minutes * MINUTE;
    case 'pomodoro': return config.timing.focusMinutes * MINUTE;
    case 'stopwatch': return null;
  }
}

function newPhase(kind: PhaseKind, round: number, durationMs: number | null, startedAt: number | null): FocusPhase {
  return { kind, round, durationMs, startedAt, accumulatedMs: 0, resumedAt: startedAt };
}

export function startFocusTimer(id: string, config: FocusConfig, epochMs: number, topic?: Topic): FocusRun {
  if (!id || !Number.isSafeInteger(epochMs) || epochMs < 0 || !validFocusConfig(config)) {
    throw new RangeError('Invalid Focus timer start.');
  }
  const frozen: FocusConfig = config.mode === 'pomodoro'
    ? { ...config, timing: { ...config.timing } } : { ...config };
  return {
    id, revision: 0, config: frozen,
    phase: newPhase('focus', 1, focusDuration(frozen), epochMs),
    topic: topic ? { ...topic } : { subject: '', topic: '' },
    completed: [], nextRoundTiming: null, checkElapsed: false,
  };
}

/**
 * Start an anchor after a fresh read/reconciliation or a committed transition.
 * Pass the last projection only when it belongs to this same phase and revision.
 */
export function anchorFocusClock(run: FocusRun, epochMs: number, monotonicMs: number, elapsedMs = run.phase.accumulatedMs): FocusClockAnchor {
  return { id: run.id, revision: run.revision, epochMs, monotonicMs, activeMs: Math.max(run.phase.accumulatedMs, elapsedMs) };
}

function clockOf(run: FocusRun, reading: FocusReading) {
  const phase = run.phase;
  let activeMs = phase.accumulatedMs;
  let time = reading.epochMs;
  let checkElapsed = Boolean(reading.checkElapsed);
  if (phase.resumedAt !== null) {
    if (reading.kind === 'visible') {
      const a = reading.anchor;
      if (a.id !== run.id || a.revision !== run.revision) {
        throw new RangeError('Refresh the clock anchor for the current Focus run.');
      }
      const delta = Math.max(0, Math.floor(reading.monotonicMs - a.monotonicMs));
      const wallDelta = reading.epochMs - a.epochMs;
      checkElapsed ||= Math.abs(wallDelta - delta) > CLOCK_DRIFT;
      activeMs = Math.max(activeMs, a.activeMs + delta);
      time = a.epochMs + delta;
    } else {
      activeMs += Math.max(0, reading.epochMs - phase.resumedAt);
      // Optional same-run/same-revision projection retained by the caller.
      // Fresh pages without a projection can only trust persisted active time.
      if (reading.lastKnownActiveMs !== undefined && reading.lastKnownActiveMs > activeMs) {
        time += reading.lastKnownActiveMs - activeMs;
        activeMs = reading.lastKnownActiveMs;
        checkElapsed = true;
      }
      // A closed-page wall change is indistinguishable from real elapsed time.
      checkElapsed ||= reading.epochMs !== phase.resumedAt;
    }
  }
  return { activeMs, time, checkElapsed };
}

export function readFocusTimer(run: FocusRun, reading: FocusReading) {
  const clock = clockOf(run, reading);
  const { phase } = run;
  const activeMs = phase.durationMs === null ? clock.activeMs : Math.min(clock.activeMs, phase.durationMs);
  return {
    activeMs,
    remainingMs: phase.durationMs === null ? null : phase.durationMs - activeMs,
    state: phase.startedAt === null ? 'waiting' : phase.resumedAt === null ? 'paused' : 'running',
    checkElapsed: run.checkElapsed || clock.checkElapsed,
  } as const;
}

function capture(run: FocusRun, activeMs: number, endedAt: number, reading: FocusReading, early: boolean): FocusRun {
  if (run.phase.kind !== 'focus' || activeMs <= 0) return run;
  const dateAt = reading.dateAt ?? ((when: number) => toDateKey(new Date(when)));
  // A recovery callback does not establish when the page went away. Only
  // label deadlines inside an evidenced away interval; a deadline that had
  // already passed by hide may simply have missed an on-page redraw.
  const withinAway = reading.kind === 'recovery' && reading.awaySinceEpochMs !== undefined
    && Number.isSafeInteger(reading.awaySinceEpochMs) && reading.awaySinceEpochMs >= 0
    && endedAt > reading.awaySinceEpochMs && endedAt <= reading.epochMs;
  const provenance: FocusRound['provenance'] = reading.kind === 'visible' || early ? 'observed'
    : withinAway ? 'completed-while-away' : 'recovered';
  return {
    ...run,
    completed: [...run.completed, {
      ...run.topic, round: run.phase.round, activeMs, endedAt, studyDate: dateAt(endedAt), provenance,
      unfinished: early && run.config.mode === 'pomodoro',
    }],
  };
}

function prepareFocusRound(run: FocusRun, round: number, startedAt: number | null): FocusRun {
  if (run.config.mode !== 'pomodoro') return run;
  const timing = run.nextRoundTiming ?? run.config.timing;
  return {
    ...run, config: { ...run.config, timing }, nextRoundTiming: null,
    phase: newPhase('focus', round, timing.focusMinutes * MINUTE, startedAt),
  };
}

function afterPhase(run: FocusRun, at: number): FocusRun | null {
  if (run.config.mode !== 'pomodoro' || run.phase.kind === 'long-break') return null;
  const { phase, config } = run;
  if (phase.kind === 'short-break') {
    if (config.transitions === 'fully-automatic') return prepareFocusRound(run, phase.round + 1, at);
    // Keep a next-round override pending; apply if and when the student starts.
    return { ...run, phase: newPhase('focus', phase.round + 1, (run.nextRoundTiming ?? config.timing).focusMinutes * MINUTE, null) };
  }
  const last = phase.round === config.timing.rounds;
  return {
    ...run,
    phase: newPhase(
      last ? 'long-break' : 'short-break', phase.round,
      (last ? config.timing.longBreakMinutes : config.timing.shortBreakMinutes) * MINUTE,
      config.transitions === 'manual' ? null : at,
    ),
  };
}

function review(run: FocusRun, carriedAction: boolean): FocusTransition {
  return { kind: 'review', review: { runId: run.id, rounds: run.completed, checkElapsed: run.checkElapsed }, carriedAction };
}

function applied(original: FocusRun, run: FocusRun, carriedAction = true): FocusTransition {
  return { kind: 'updated', run: { ...run, revision: original.revision + 1 }, carriedAction };
}

export function nextFocusRound(run: FocusRun): number | null {
  if (run.config.mode !== 'pomodoro' || run.phase.kind === 'long-break') return null;
  const next = run.phase.kind === 'focus' && run.phase.startedAt === null ? run.phase.round : run.phase.round + 1;
  return next <= run.config.timing.rounds ? next : null;
}

/**
 * Only apply an action to the expected revision. A deadline reached first
 * advances the phase instead; the UI must not replay an action on the new phase.
 * This does not substitute for re-reading both stores under the shared write lock.
 */
export function transitionFocusTimer(
  original: FocusRun,
  expected: Pick<FocusRun, 'id' | 'revision'>,
  action: FocusAction,
  reading: FocusReading,
): FocusTransition {
  if (expected.id !== original.id || expected.revision !== original.revision) {
    return { kind: 'unchanged', run: original, reason: 'stale' };
  }
  const clock = clockOf(original, reading);
  let run = { ...original, checkElapsed: original.checkElapsed || clock.checkElapsed };
  let activeMs = clock.activeMs;
  let caughtUp = false;
  // Each configured cycle has at most 12 focus phases and 12 breaks.
  for (let n = 0; n < 24; n++) {
    const { durationMs, resumedAt } = run.phase;
    if (resumedAt === null || durationMs === null || activeMs < durationMs) break;
    caughtUp = true;
    const deadline = clock.time - (activeMs - durationMs);
    run = capture(run, durationMs, deadline, reading, false);
    const next = afterPhase(run, deadline);
    if (!next) return review(run, action.type === 'tick');
    run = next;
    activeMs = Math.max(0, clock.time - deadline);
  }
  if (caughtUp) {
    // Preserve any time already spent in the successor phase when the caller
    // creates its next monotonic anchor, even after a wall-clock change.
    if (run.phase.resumedAt !== null) {
      run = { ...run, phase: { ...run.phase, accumulatedMs: activeMs, resumedAt: reading.epochMs } };
    }
    return applied(original, run, action.type === 'tick');
  }

  const phase = run.phase;
  // If an edit commits mid-phase, checkpoint exact progress and re-anchor to
  // the observed wall clock. A reload must not shed elapsed time after a clock
  // correction or restart the phase because its revision changed.
  const editPhase = phase.resumedAt === null ? phase
    : { ...phase, accumulatedMs: activeMs, resumedAt: reading.epochMs };
  const unchanged = (): FocusTransition => ({ kind: 'unchanged', run: original, reason: 'not-applicable' });
  switch (action.type) {
    case 'tick': return unchanged();
    case 'pause':
      return phase.resumedAt === null ? unchanged()
        : applied(original, { ...run, phase: { ...phase, accumulatedMs: activeMs, resumedAt: null } });
    case 'resume':
      return phase.resumedAt !== null || phase.startedAt === null ? unchanged()
        : applied(original, { ...run, phase: { ...phase, resumedAt: reading.epochMs } });
    case 'start-phase':
      if (phase.startedAt !== null) return unchanged();
      return applied(original, phase.kind === 'focus' ? prepareFocusRound(run, phase.round, reading.epochMs)
        : { ...run, phase: newPhase(phase.kind, phase.round, phase.durationMs, reading.epochMs) });
    case 'finish':
      return review(capture(run, activeMs, reading.epochMs, reading, true), true);
    case 'skip-break': {
      if (phase.kind === 'focus' || run.config.mode !== 'pomodoro') return unchanged();
      const next = afterPhase(run, reading.epochMs);
      return next ? applied(original, next) : review(run, true);
    }
    case 'edit-topic':
      return applied(original, { ...run, phase: editPhase, topic: { subject: action.subject, topic: action.topic } });
    case 'set-transitions':
      return run.config.mode !== 'pomodoro' || !validTransitions(action.transitions) ? unchanged()
        : applied(original, { ...run, phase: editPhase, config: { ...run.config, transitions: action.transitions } });
    case 'apply-next-round': {
      const next = nextFocusRound(run);
      if (next === null || !validPomodoroTiming(action.timing) || next > action.timing.rounds) return unchanged();
      const nextRoundTiming = { ...action.timing };
      return applied(original, {
        ...run, nextRoundTiming,
        phase: phase.startedAt === null && phase.kind === 'focus'
          ? { ...phase, durationMs: nextRoundTiming.focusMinutes * MINUTE } : editPhase,
      });
    }
  }
}

export interface FocusReviewEntry extends Topic {
  studyDate: string;
  minutes: number;
  activeMs: number;
  rounds: readonly number[];
}

/** Review proposals are not validated Session objects or a storage write. */
export function focusReviewEntries(rounds: readonly FocusRound[], view: 'grouped' | 'separate', excluded: ReadonlySet<number> = new Set()) {
  const groups = new Map<string, FocusRound[]>();
  for (const round of rounds) {
    if (excluded.has(round.round) || round.activeMs <= 0) continue;
    const key = JSON.stringify([round.studyDate, subjectKey(round.subject)]);
    const group = groups.get(key);
    if (group) group.push(round);
    else groups.set(key, [round]);
  }

  let activeMs = 0;
  const entries: FocusReviewEntry[] = [];
  for (const group of groups.values()) {
    const measured = group.reduce((sum, round) => sum + round.activeMs, 0);
    activeMs += measured;
    if (measured < MINUTE) continue;
    const minutes = Math.round(measured / MINUTE);
    const first = group[0]!;
    if (view === 'grouped') {
      entries.push({
        subject: normalizeSubject(first.subject), topic: group.every((round) => round.topic === first.topic) ? first.topic : '',
        studyDate: first.studyDate, minutes, activeMs: measured, rounds: group.map((round) => round.round),
      });
      continue;
    }
    // Completed rounds use whole minutes. The remaining rounded minutes belong
    // to the unfinished round. The floor/remainder also handles edited reviews.
    const shares = group.map((round, index) => ({
      round, index, minutes: Math.floor(round.activeMs / MINUTE), remainder: round.activeMs % MINUTE,
    }));
    const extra = minutes - shares.reduce((sum, share) => sum + share.minutes, 0);
    const byRemainder = shares.slice().sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (const share of byRemainder.slice(0, extra)) share.minutes++;
    for (const { round, minutes: proposed } of shares) {
      if (proposed === 0) continue;
      entries.push({
        subject: normalizeSubject(round.subject), topic: round.topic,
        studyDate: round.studyDate, minutes: proposed, activeMs: round.activeMs, rounds: [round.round],
      });
    }
  }
  if (view === 'separate') entries.sort((a, b) => a.rounds[0]! - b.rounds[0]!);
  return { activeMs, proposedMinutes: entries.reduce((sum, entry) => sum + entry.minutes, 0), entries };
}

/** Dates where the proposed batch plus existing records exceeds the study cap. */
export function focusReviewOverCap(
  proposed: readonly Pick<FocusReviewEntry, 'studyDate' | 'minutes'>[],
  existing: readonly Pick<FocusReviewEntry, 'studyDate' | 'minutes'>[],
): string[] {
  const used = new Map<string, number>();
  for (const entry of existing) used.set(entry.studyDate, (used.get(entry.studyDate) ?? 0) + entry.minutes);
  const over = new Set<string>();
  for (const entry of proposed) {
    const total = (used.get(entry.studyDate) ?? 0) + entry.minutes;
    used.set(entry.studyDate, total);
    if (total > 1440) over.add(entry.studyDate);
  }
  return Array.from(over).sort();
}
