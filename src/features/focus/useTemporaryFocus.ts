import { useEffect, useReducer } from 'react';
import {
  anchorFocusClock, DEFAULT_COUNTDOWN_MINUTES, POMODORO_PRESETS, readFocusTimer, startFocusTimer,
  transitionFocusTimer, type FocusAction, type FocusClockAnchor, type FocusConfig, type FocusReading,
  type FocusReview, type FocusRun, type PomodoroTransitions,
} from '../../domain/focusTimer';
import type { FocusMode, FocusWorkspaceAction, FocusWorkspaceProps } from './FocusWorkspace';

type Reading = { epochMs: number; monotonicMs: number };
type Runtime = { now(): Reading };
export type TemporaryFocusAvailability = 'confirmed-empty-unwritable' | 'unknown' | 'other-run' | 'writable';
type InFlight = {
  run: FocusRun; anchor: FocusClockAnchor; last: Reading; needsCheck: boolean;
};
type State = {
  enabled: boolean;
  mode: FocusMode;
  countdown: string;
  transitions: PomodoroTransitions | null;
  inFlight: InFlight | null;
  completed: FocusReview | null;
  reviews: readonly FocusReview[];
  serial: number;
};
type Event =
  | { type: 'consent' }
  | { type: 'mode'; mode: FocusMode }
  | { type: 'duration'; value: string }
  | { type: 'preferences'; transitions: PomodoroTransitions }
  | { type: 'start'; at: Reading }
  | { type: 'next' }
  | { type: 'discard-review'; id: string }
  | { type: 'action'; action: FocusAction; at: Reading; id: string; revision?: number }
  | { type: 'visible'; at: Reading; id: string; awaySinceEpochMs: number | null };

const browserClock: Runtime = {
  now: () => ({ epochMs: Date.now(), monotonicMs: performance.now() }),
};
const initial: State = {
  enabled: false, mode: 'countdown', countdown: String(DEFAULT_COUNTDOWN_MINUTES),
  transitions: null, inFlight: null, completed: null, reviews: [], serial: 0,
};
const tick: FocusAction = { type: 'tick' };
const validClock = ({ epochMs, monotonicMs }: Reading) =>
  Number.isSafeInteger(epochMs) && epochMs >= 0 && Number.isFinite(monotonicMs) && monotonicMs >= 0;

function countdownMinutes(value: string) {
  const minutes = /^[0-9]{1,3}$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 240 ? minutes : null;
}

function selectedConfig(state: State): FocusConfig | null {
  if (state.mode === 'stopwatch') return { mode: 'stopwatch' };
  if (state.mode === 'countdown') {
    const minutes = countdownMinutes(state.countdown);
    return minutes === null ? null : { mode: 'countdown', minutes };
  }
  return state.transitions ? { mode: 'pomodoro', timing: POMODORO_PRESETS.classic, transitions: state.transitions } : null;
}

function visibleReading(inFlight: InFlight, at = inFlight.last): FocusReading {
  return { kind: 'visible', ...at, anchor: inFlight.anchor, checkElapsed: inFlight.needsCheck };
}

function advance(state: State, action: FocusAction, at: Reading, awaySinceEpochMs: number | null = null): State {
  const current = state.inFlight;
  if (!current || !validClock(at)) return state;
  const prior = readFocusTimer(current.run, visibleReading(current));
  const clock = { ...at, monotonicMs: Math.max(at.monotonicMs, current.last.monotonicMs) };
  const reading: FocusReading = awaySinceEpochMs === null
    ? visibleReading(current, clock)
    : { kind: 'recovery', epochMs: clock.epochMs, awaySinceEpochMs, lastKnownActiveMs: prior.activeMs,
      checkElapsed: current.needsCheck || prior.checkElapsed };
  const projected = readFocusTimer(current.run, reading);
  const next = transitionFocusTimer(current.run, current.run, action, reading);
  if (next.kind === 'review') {
    return {
      ...state, inFlight: null, completed: next.review,
      reviews: next.review.rounds.length ? [...state.reviews, next.review] : state.reviews,
    };
  }
  if (next.kind === 'updated') {
    return {
      ...state,
      inFlight: {
        run: next.run, last: clock, needsCheck: next.run.checkElapsed,
        anchor: anchorFocusClock(next.run, clock.epochMs, clock.monotonicMs),
      },
    };
  }
  return {
    ...state,
    inFlight: {
      run: current.run, last: clock, needsCheck: projected.checkElapsed,
      anchor: awaySinceEpochMs === null ? current.anchor
        : anchorFocusClock(current.run, clock.epochMs, clock.monotonicMs, projected.activeMs),
    },
  };
}

function update(state: State, event: Event): State {
  if (event.type === 'consent') return state.enabled ? state : { ...state, enabled: true };
  if (!state.enabled) return state;
  const editable = state.inFlight === null;
  switch (event.type) {
    case 'mode': return editable ? { ...state, mode: event.mode, completed: null } : state;
    case 'duration': return editable ? { ...state, countdown: event.value.slice(0, 16) } : state;
    case 'preferences': return editable ? { ...state, transitions: event.transitions } : state;
    case 'next': return editable ? { ...state, completed: null } : state;
    case 'discard-review':
      return {
        ...state, completed: state.completed?.runId === event.id ? null : state.completed,
        reviews: state.reviews.filter(review => review.runId !== event.id),
      };
    case 'start': {
      const config = selectedConfig(state);
      if (!editable || state.completed || !config || !validClock(event.at)) return state;
      const serial = state.serial + 1;
      const run = startFocusTimer('temporary-focus-' + serial, config, event.at.epochMs);
      return {
        ...state, serial,
        inFlight: {
          run, last: event.at, needsCheck: false,
          anchor: anchorFocusClock(run, event.at.epochMs, event.at.monotonicMs),
        },
      };
    }
    case 'action':
      return state.inFlight?.run.id === event.id
        && (event.revision === undefined || state.inFlight.run.revision === event.revision)
        ? advance(state, event.action, event.at) : state;
    case 'visible':
      return state.inFlight?.run.id === event.id ? advance(state, tick, event.at, event.awaySinceEpochMs) : state;
  }
}

function workspace(state: State): Omit<FocusWorkspaceProps, 'onAction'> {
  const current = state.inFlight;
  const view = current ? readFocusTimer(current.run, visibleReading(current)) : null;
  const showState: FocusWorkspaceProps['state'] = current && view
    ? view.state === 'waiting'
      ? { kind: 'waiting', nextPhase: current.run.phase.kind, completedPhase: current.run.phase.kind === 'focus' ? 'short-break' : 'focus' }
      : { kind: view.state, phase: current.run.phase.kind }
    : { kind: state.completed ? 'finished' : 'idle' };
  const setupMinutes = countdownMinutes(state.countdown);
  const total = current?.run.phase.durationMs !== undefined
    ? current.run.phase.durationMs
    : state.mode === 'countdown' ? (setupMinutes ?? DEFAULT_COUNTDOWN_MINUTES) * 60_000
      : state.mode === 'pomodoro' ? POMODORO_PRESETS.classic.focusMinutes * 60_000 : null;
  const seconds = view
    ? view.remainingMs === null ? Math.floor(view.activeMs / 1000) : Math.ceil(view.remainingMs / 1000)
    : state.completed ? 0 : (total ?? 0) / 1000;
  const currentConfig = current?.run.config ?? selectedConfig(state);
  return {
    mode: current?.run.config.mode ?? state.mode,
    state: showState,
    clock: total === null ? { seconds } : { seconds, totalSeconds: total / 1000 },
    subject: current?.run.topic.subject,
    topic: current?.run.topic.topic,
    pomodoro: state.mode === 'pomodoro' ? {
      round: current?.run.phase.round ?? 1,
      rounds: currentConfig?.mode === 'pomodoro' ? currentConfig.timing.rounds : POMODORO_PRESETS.classic.rounds,
      transition: currentConfig?.mode === 'pomodoro' ? currentConfig.transitions : state.transitions,
    } : undefined,
    countdownSetup: state.mode === 'countdown' ? {
      minutes: state.countdown,
      error: setupMinutes === null ? 'Enter a whole number from 1 to 240.' : undefined,
    } : undefined,
    pendingCount: state.reviews.length,
    temporary: state.enabled,
    announcement: state.completed ? 'Timer finished. No study record was saved.' : undefined,
    recoveryNotice: (view?.checkElapsed || state.completed?.checkElapsed) ? 'Check elapsed time in review.' : undefined,
  };
}

/**
 * Explicitly consented, tab-local Focus only. Does not access localStorage,
 * IndexedDB, app session writers, audio, notifications, network, or navigation.
 * A parent must separately establish no saved active run, show the limitation
 * and Retry before asking for consent, and handle the review sheet. Never use this controller as proof of persistent Focus.
 */
export function useTemporaryFocus(availability: TemporaryFocusAvailability, runtime: Runtime = browserClock) {
  const canConsent = availability === 'confirmed-empty-unwritable';
  const [state, dispatch] = useReducer(update, initial);
  const runningId = state.inFlight?.run.phase.resumedAt != null ? state.inFlight.run.id : null;
  useEffect(() => {
    if (runningId === null) return;
    let interval: ReturnType<typeof setInterval> | null = null;
    let awaySinceEpochMs: number | null = null;
    const stop = () => {
      if (interval === null) return;
      clearInterval(interval);
      interval = null;
    };
    const start = () => {
      if (interval !== null) return;
      interval = setInterval(() => dispatch({ type: 'action', action: tick, at: runtime.now(), id: runningId }), 1000);
    };
    const hidden = () => {
      awaySinceEpochMs ??= runtime.now().epochMs;
      stop();
    };
    const shown = () => {
      if (document.visibilityState === 'hidden') { hidden(); return; }
      if (awaySinceEpochMs !== null) {
        dispatch({ type: 'visible', at: runtime.now(), id: runningId, awaySinceEpochMs });
        awaySinceEpochMs = null;
      }
      start();
    };
    const visibility = () => { if (document.visibilityState === 'hidden') hidden(); else shown(); };
    visibility();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hidden);
    window.addEventListener('pageshow', shown);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hidden);
      window.removeEventListener('pageshow', shown);
    };
  }, [runningId, runtime]);

  const apply = (action: FocusAction) => {
    const run = state.inFlight?.run;
    if (!run) return false;
    dispatch({ type: 'action', action, at: runtime.now(), id: run.id, revision: run.revision });
    return true;
  };

  return {
    isConsented: state.enabled,
    canConsent,
    view: workspace(state),
    completedReview: state.completed,
    pendingReviews: state.reviews,
    consent: () => {
      if (!canConsent) return false;
      dispatch({ type: 'consent' });
      return true;
    },
    nextRun: () => dispatch({ type: 'next' }),
    discardReview: (id: string) => dispatch({ type: 'discard-review', id }),
    /** Returns false for a view action the parent must present or handle itself. */
    act: (action: FocusWorkspaceAction) => {
      if (!state.enabled) return false;
      switch (action.type) {
        case 'mode': case 'duration': dispatch(action); return true;
        case 'transition': {
          if (!state.inFlight) dispatch({ type: 'preferences', transitions: action.transition });
          else return apply({ type: 'set-transitions', transitions: action.transition });
          return true;
        }
        case 'start':
          if (!canConsent) return false;
          dispatch({ type: 'start', at: runtime.now() });
          return true;
        case 'pause': case 'resume': case 'finish': case 'skip-break':
          return apply({ type: action.type });
        case 'start-break': case 'start-focus':
          return apply({ type: 'start-phase' });
        default: return false;
      }
    },
  };
}
