import { describe, expect, it } from 'vitest';
import {
  anchorFocusClock, POMODORO_PRESETS, startFocusTimer, transitionFocusTimer,
  type FocusAction, type FocusReading, type FocusRun,
} from './focusTimer';
import { isFocusRun } from './focusRunValidation';

const MINUTE = 60_000;
const BEGIN = Date.UTC(2026, 11, 19, 10);
const roundTrip = (run: FocusRun): unknown => JSON.parse(JSON.stringify(run)) as unknown;
const countdown = () => startFocusTimer('record-1', { mode: 'countdown', minutes: 25 }, BEGIN);
const pomodoro = (transitions: 'manual' | 'auto-breaks' | 'fully-automatic' = 'manual') =>
  startFocusTimer('record-2', { mode: 'pomodoro', transitions, timing: POMODORO_PRESETS.classic }, BEGIN);

function update(run: FocusRun, action: FocusAction, reading: FocusReading): FocusRun {
  const changed = transitionFocusTimer(run, run, action, reading);
  if (changed.kind !== 'updated') throw new Error('Fixture must produce an updated run');
  return changed.run;
}

function recovered(at: number, dateAt?: (epochMs: number) => string): FocusReading {
  return { kind: 'recovery', epochMs: at, dateAt };
}

describe('FocusRun serialization validator', () => {
  it('accepts actual engine starts of each mode, without changing their data', () => {
    const stopwatch = startFocusTimer('stopwatch-1', { mode: 'stopwatch' }, BEGIN);
    for (const run of [countdown(), stopwatch, pomodoro()]) {
      const saved = roundTrip(run);
      expect(isFocusRun(saved)).toBe(true);
      expect(saved).toEqual(run);
    }
  });

  it('accepts a paused countdown and a legitimate resume before its original wall-clock start', () => {
    const run = countdown();
    const paused = update(run, { type: 'pause' }, {
      kind: 'visible', epochMs: BEGIN - 5 * MINUTE, monotonicMs: MINUTE,
      anchor: anchorFocusClock(run, BEGIN, 0),
    });
    expect(paused.phase).toMatchObject({ startedAt: BEGIN, resumedAt: null, accumulatedMs: MINUTE });
    expect(isFocusRun(roundTrip(paused))).toBe(true);
    const resumed = update(paused, { type: 'resume' }, recovered(BEGIN - 4 * MINUTE));
    expect(resumed.phase.resumedAt).toBeLessThan(BEGIN);
    expect(isFocusRun(roundTrip(resumed))).toBe(true);
  });

  it('does not impose a session minutes cap on a long paused stopwatch', () => {
    const run = startFocusTimer('stopwatch-2', { mode: 'stopwatch' }, BEGIN);
    const elapsed = 3 * 24 * 60 * MINUTE;
    const paused = update(run, { type: 'pause' }, recovered(BEGIN + elapsed));
    expect(paused.phase.accumulatedMs).toBe(elapsed);
    expect(isFocusRun(roundTrip(paused))).toBe(true);
  });

  it('accepts a recovered waiting break and a waiting focus with an approved next-round override', () => {
    const run = pomodoro();
    const waitingBreak = update(run, { type: 'tick' }, recovered(BEGIN + 26 * MINUTE));
    expect(waitingBreak.phase).toMatchObject({ kind: 'short-break', startedAt: null, resumedAt: null, accumulatedMs: 0 });
    expect(isFocusRun(roundTrip(waitingBreak))).toBe(true);
    const waitingFocus = update(waitingBreak, { type: 'skip-break' }, recovered(BEGIN + 27 * MINUTE));
    const override = update(waitingFocus, { type: 'apply-next-round', timing: POMODORO_PRESETS.deepWork },
      recovered(BEGIN + 27 * MINUTE));
    expect(isFocusRun(roundTrip(override))).toBe(true);
    const onRoundTwo = update(override, { type: 'start-phase' }, recovered(BEGIN + 28 * MINUTE));
    expect(onRoundTwo.completed[0]?.activeMs).toBe(25 * MINUTE);
    expect(onRoundTwo.phase.durationMs).toBe(50 * MINUTE);
    expect(isFocusRun(roundTrip(onRoundTwo))).toBe(true);
  });

  it('accepts fully automatic recovery and does not reorder dates after a zone change', () => {
    const run = pomodoro('fully-automatic');
    const runningBreak = update(run, { type: 'tick' }, recovered(BEGIN + 26 * MINUTE, () => '2026-12-20'));
    const roundThree = update(runningBreak, { type: 'tick' }, {
      kind: 'recovery', epochMs: BEGIN + 64 * MINUTE, awaySinceEpochMs: BEGIN + 26 * MINUTE,
      dateAt: () => '2026-12-19',
    });
    expect(roundThree.completed.map((entry) => [entry.studyDate, entry.provenance])).toEqual([
      ['2026-12-20', 'recovered'], ['2026-12-19', 'completed-while-away'],
    ]);
    expect(isFocusRun(roundTrip(roundThree))).toBe(true);
  });

  it.each([
    null, 'timer', [], { schemaVersion: 1 },
    { runId: 'review-only', rounds: [], checkElapsed: false },
    { resetPending: { schemaVersion: 1 } },
    { ...countdown(), schemaVersion: 1 },
    { ...countdown(), resetPending: false },
    { ...countdown(), anchor: anchorFocusClock(countdown(), BEGIN, 0) },
    { ...countdown(), completed: [undefined] },
    { ...countdown(), id: '' },
    { ...countdown(), revision: -1 },
    { ...countdown(), revision: 1.5 },
    { ...countdown(), revision: Number.MAX_SAFE_INTEGER },
    { ...countdown(), checkElapsed: 'true' },
    { ...countdown(), config: { mode: 'pomodoro', timing: null } },
    { ...countdown(), config: { mode: 'countdown', minutes: 241 } },
    { ...countdown(), config: { mode: 'stopwatch', minutes: 25 } },
    { ...countdown(), config: { mode: 'countup' } },
    { ...countdown(), phase: { ...countdown().phase, resumedAt: Number.POSITIVE_INFINITY } },
    { ...countdown(), phase: { ...countdown().phase, startedAt: Date.UTC(10000, 0, 1) } },
    { ...countdown(), phase: { ...countdown().phase, accumulatedMs: 1.1 } },
    { ...countdown(), phase: { ...countdown().phase, accumulatedMs: 25 * MINUTE } },
    { ...countdown(), phase: { ...countdown().phase, durationMs: 20 * MINUTE } },
    { ...countdown(), phase: { ...countdown().phase, kind: 'long-break' } },
    { ...countdown(), phase: { ...countdown().phase, startedAt: null } },
    { ...countdown(), phase: { ...countdown().phase, startedAt: null, resumedAt: null } },
    { ...countdown(), nextRoundTiming: POMODORO_PRESETS.classic },
    { ...countdown(), topic: { subject: 'Maths' } },
  ])('fails closed for malformed value %#', (value) => {
    expect(isFocusRun(value)).toBe(false);
  });

  it('rejects incoherent Pomodoro histories, unknown round states, sparse data, and review-only rounds', () => {
    const run = pomodoro();
    const waiting = update(run, { type: 'tick' }, recovered(BEGIN + 26 * MINUTE));
    const first = waiting.completed[0]!;
    const sparse = new Array(1);
    Object.defineProperty(sparse, 'unrelated', { enumerable: true, value: first });
    for (const completed of [
      [], [first, first], [{ ...first, round: 2 }], [{ ...first, unfinished: true }],
      [{ ...first, provenance: 'estimated' }], [{ ...first, activeMs: 7 }],
      [{ ...first, studyDate: '2026-02-29' }], [{ ...first, postponed: true }], sparse,
    ]) {
      expect(isFocusRun({ ...waiting, completed })).toBe(false);
    }
    expect(isFocusRun({ ...waiting, phase: { ...waiting.phase, accumulatedMs: 1 } })).toBe(false);
    expect(isFocusRun({ ...waiting, nextRoundTiming: { ...POMODORO_PRESETS.classic, rounds: 1 } })).toBe(false);
    expect(isFocusRun({ ...waiting, phase: { ...waiting.phase, kind: 'long-break' } })).toBe(false);
  });

  it('does not invoke accessors while rejecting a non-serializable record', () => {
    let reads = 0;
    const accessor = { ...countdown() };
    Object.defineProperty(accessor, 'id', { enumerable: true, get() { reads++; return 'unsafe'; } });
    expect(isFocusRun(accessor)).toBe(false);
    expect(reads).toBe(0);
    expect(isFocusRun(Object.create(countdown()) as unknown)).toBe(false);
  });
});
