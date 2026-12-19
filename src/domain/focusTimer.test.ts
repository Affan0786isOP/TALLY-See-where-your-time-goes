import { describe, expect, it } from 'vitest';
import {
  anchorFocusClock, estimateFocusCycle, focusReviewEntries, focusReviewOverCap, POMODORO_PRESETS, readFocusTimer,
  startFocusTimer, transitionFocusTimer, validFocusConfig, validPomodoroTiming,
} from './focusTimer';
import type { FocusAction, FocusReading, FocusRound, FocusRun, FocusTransition, PomodoroTransitions } from './focusTimer';

const MIN = 60_000;
const SECOND = 1000;
const BEGIN = Date.UTC(2026, 11, 19, 10, 30);
const localDay = (epochMs: number) => new Date(epochMs + 330 * MIN).toISOString().slice(0, 10);
const countdown = (minutes = 25, begin = BEGIN) => startFocusTimer('first', { mode: 'countdown', minutes }, begin);
const pomodoro = (transitions: PomodoroTransitions) => startFocusTimer('first',
  { mode: 'pomodoro', transitions, timing: POMODORO_PRESETS.classic }, BEGIN, { subject: 'Maths', topic: '' });

function visible(run: FocusRun, delta: number, steppedWall?: number): FocusReading {
  const from = run.phase.resumedAt ?? BEGIN;
  return {
    kind: 'visible', epochMs: steppedWall ?? from + delta, monotonicMs: delta,
    anchor: anchorFocusClock(run, from, 0), dateAt: localDay,
  };
}
function recovery(epochMs: number, knownAway = true): FocusReading {
  return { kind: 'recovery', epochMs, ...(knownAway ? { awaySinceEpochMs: BEGIN } : {}), dateAt: localDay };
}
function act(run: FocusRun, action: FocusAction, reading: FocusReading): FocusTransition {
  return transitionFocusTimer(run, run, action, reading);
}
function updated(result: FocusTransition): FocusRun {
  if (result.kind !== 'updated') throw new Error('Expected an updated run: ' + result.kind);
  return result.run;
}
function reviewed(result: FocusTransition) {
  if (result.kind !== 'review') throw new Error('Expected review: ' + result.kind);
  return result.review;
}

describe('Focus setup and clock', () => {
  it('validates limits independently of the day cap and estimates Classic with its final long break (FT-05, FT-11)', () => {
    for (const v of [0, 0.5, 241, Infinity]) expect(validFocusConfig({ mode: 'countdown', minutes: v })).toBe(false);
    for (const v of [1, 240]) expect(validFocusConfig({ mode: 'countdown', minutes: v })).toBe(true);
    const timing = POMODORO_PRESETS.classic;
    expect(validPomodoroTiming({ focusMinutes: 120, shortBreakMinutes: 60, longBreakMinutes: 60, rounds: 12 })).toBe(true);
    expect(validPomodoroTiming({ ...timing, focusMinutes: 121 })).toBe(false);
    expect(validPomodoroTiming({ ...timing, longBreakMinutes: 61 })).toBe(false);
    expect(validPomodoroTiming({ ...timing, shortBreakMinutes: 0 })).toBe(false);
    expect(validPomodoroTiming({ ...timing, rounds: 13 })).toBe(false);
    expect(() => startFocusTimer('first', { mode: 'countdown', minutes: Infinity }, BEGIN)).toThrow(RangeError);
    expect(estimateFocusCycle(timing, BEGIN)).toEqual({ focusMinutes: 100, breakMinutes: 30, finishEpochMs: BEGIN + 130 * MIN });
    expect(countdown().topic.subject).toBe('');
  });

  it('counts active time exactly once across pause, reload and resume (B2-01–05)', () => {
    const initial = countdown();
    const paused = updated(act(initial, { type: 'pause' }, visible(initial, 5 * MIN)));
    expect(readFocusTimer(paused, recovery(BEGIN + 8 * MIN))).toMatchObject({ activeMs: 5 * MIN, state: 'paused', checkElapsed: false });
    const restored: FocusRun = JSON.parse(JSON.stringify(paused));
    const resumed = updated(act(restored, { type: 'resume' }, recovery(BEGIN + 8 * MIN)));
    expect(readFocusTimer(resumed, visible(resumed, 2 * MIN))).toMatchObject({ activeMs: 7 * MIN, remainingMs: 18 * MIN, state: 'running' });
    const result = reviewed(act(resumed, { type: 'finish' }, visible(resumed, 2 * MIN)));
    expect(result.rounds).toEqual([expect.objectContaining({ activeMs: 7 * MIN, unfinished: false })]);
  });

  it('keeps visible time monotonic across wall jumps and preserves a clock warning on edit (V3-06)', () => {
    const run = countdown();
    expect(readFocusTimer(run, visible(run, 3 * MIN, BEGIN + 2 * 60 * MIN))).toMatchObject({ activeMs: 3 * MIN, checkElapsed: true });
    expect(act(run, { type: 'tick' }, visible(run, 3 * MIN, BEGIN + 2 * 60 * MIN)).kind).toBe('unchanged');
    expect(readFocusTimer(run, visible(run, 4 * MIN, BEGIN - 10 * MIN))).toMatchObject({ activeMs: 4 * MIN, checkElapsed: true });
    const edit = updated(act(run, { type: 'edit-topic', subject: 'Science', topic: 'Optics' }, visible(run, 4 * MIN, BEGIN - 10 * MIN)));
    expect(readFocusTimer(edit, visible(edit, 2 * MIN))).toMatchObject({ activeMs: 6 * MIN, checkElapsed: true });
    expect(readFocusTimer(edit, recovery(BEGIN - 20 * MIN))).toMatchObject({ activeMs: 4 * MIN, checkElapsed: true });
    expect(readFocusTimer(run, { kind: 'recovery', epochMs: BEGIN - MIN, lastKnownActiveMs: 3 * MIN }))
      .toMatchObject({ activeMs: 3 * MIN, checkElapsed: true });
    const finished = reviewed(act(edit, { type: 'finish' }, visible(edit, 2 * MIN)));
    expect(finished.rounds[0]).toMatchObject({ subject: 'Science', topic: 'Optics', activeMs: 6 * MIN });
  });

  it('caps recovered countdown at its deadline and assigns the deadline local date (R3, B2-10, V3-07)', () => {
    const start = Date.UTC(2026, 11, 19, 18, 20); // 23:50 in India
    const run = countdown(5, start);
    const out = reviewed(act(run, { type: 'tick' }, recovery(start + 2 * 60 * MIN)));
    expect(out.rounds[0]).toMatchObject({ studyDate: '2026-12-19', activeMs: 5 * MIN, endedAt: start + 5 * MIN });
    const afterMidnight = countdown(15, start);
    const midnightResult = reviewed(act(afterMidnight, { type: 'tick' }, recovery(start + 2 * 60 * MIN, false)));
    expect(midnightResult.rounds[0]).toMatchObject({ studyDate: '2026-12-20', provenance: 'recovered', activeMs: 15 * MIN });
    expect(midnightResult.checkElapsed).toBe(true);
  });

  it('rejects stale expected state and does not apply actions to a successor phase (V3-02, FT-15)', () => {
    const run = countdown(1);
    expect(transitionFocusTimer(run, { id: 'another', revision: 0 }, { type: 'finish' }, visible(run, 25 * SECOND)))
      .toMatchObject({ kind: 'unchanged', reason: 'stale', run });
    const paused = updated(act(run, { type: 'pause' }, visible(run, 25 * SECOND)));
    expect(transitionFocusTimer(paused, run, { type: 'finish' }, visible(paused, 0)))
      .toMatchObject({ kind: 'unchanged', reason: 'stale', run: paused });
    const pomo = pomodoro('fully-automatic');
    const elapsed = act(pomo, { type: 'pause' }, visible(pomo, 26 * MIN));
    expect(elapsed).toMatchObject({ kind: 'updated', carriedAction: false, run: { phase: { kind: 'short-break', startedAt: BEGIN + 25 * MIN } } });
  });
});

describe('Pomodoro transitions', () => {
  it.each([
    ['manual', 'short-break', 1, null, 1],
    ['auto-breaks', 'focus', 2, null, 1],
    ['fully-automatic', 'focus', 3, BEGIN + 60 * MIN, 2],
  ] as const)('recovers %s only up to its allowed boundary (V3-05)', (mode, kind, round, startedAt, count) => {
    const initial = pomodoro(mode);
    const run = updated(act(initial, { type: 'tick' }, recovery(BEGIN + 60 * MIN)));
    expect(run.phase).toMatchObject({ kind, round, startedAt });
    expect(run.completed).toHaveLength(count);
    expect(run.completed[0]).toMatchObject({ activeMs: 25 * MIN, endedAt: BEGIN + 25 * MIN, provenance: 'completed-while-away' });
    if (startedAt === null) expect(readFocusTimer(run, recovery(BEGIN + 90 * MIN))).toMatchObject({ activeMs: 0, state: 'waiting' });
    expect(act(run, { type: 'tick' }, recovery(BEGIN + 60 * MIN)).kind).toBe('unchanged');
  });

  it('uses away evidence per deadline, not per catch-up callback', () => {
    const run = pomodoro('fully-automatic');
    for (const awaySinceEpochMs of [BEGIN + 25 * MIN, BEGIN + 26 * MIN]) {
      const caughtUp = updated(act(run, { type: 'tick' }, {
        kind: 'recovery', awaySinceEpochMs, epochMs: BEGIN + 60 * MIN, dateAt: localDay,
      }));
      expect(caughtUp.completed.map(({ provenance }) => provenance)).toEqual(['recovered', 'completed-while-away']);
    }
    const unknown = updated(act(run, { type: 'tick' }, recovery(BEGIN + 60 * MIN, false)));
    expect(unknown.completed.map(({ provenance }) => provenance)).toEqual(['recovered', 'recovered']);
  });

  it('carries elapsed successor time into the next foreground clock anchor', () => {
    const initial = pomodoro('fully-automatic');
    const nextRun = updated(act(initial, { type: 'tick' }, visible(initial, 26 * MIN, BEGIN + 120 * MIN)));
    expect(nextRun.phase).toMatchObject({
      kind: 'short-break', startedAt: BEGIN + 25 * MIN, resumedAt: BEGIN + 120 * MIN, accumulatedMs: MIN,
    });
    expect(readFocusTimer(nextRun, visible(nextRun, MIN))).toMatchObject({
      activeMs: 2 * MIN, remainingMs: 3 * MIN, checkElapsed: true,
    });
  });

  it('completes all 12 rounds and 12 breaks at the maximum configured phase count', () => {
    const run = startFocusTimer('max', { mode: 'pomodoro', transitions: 'fully-automatic',
      timing: { focusMinutes: 1, shortBreakMinutes: 1, longBreakMinutes: 1, rounds: 12 } }, BEGIN);
    const review = reviewed(act(run, { type: 'tick' }, recovery(BEGIN + 24 * MIN)));
    expect(review.rounds).toHaveLength(12);
    expect(review.rounds.at(-1)).toMatchObject({ round: 12, endedAt: BEGIN + 23 * MIN, activeMs: MIN });
  });

  it('runs the final long break then ends a fully automatic cycle with four rounds and no overtime', () => {
    const initial = pomodoro('fully-automatic');
    const long = updated(act(initial, { type: 'tick' }, recovery(BEGIN + 129 * MIN)));
    expect(long.phase).toMatchObject({ kind: 'long-break', round: 4, startedAt: BEGIN + 115 * MIN });
    const result = reviewed(act(long, { type: 'tick' }, recovery(BEGIN + 1000 * MIN)));
    expect(result.rounds.map(({ activeMs }) => activeMs)).toEqual(Array(4).fill(25 * MIN));
    expect(result.rounds[3]?.endedAt).toBe(BEGIN + 115 * MIN);
  });

  it('changes settings at the next focus start, never starting a waiting round retroactively (FT-07, AF-08)', () => {
    let run = pomodoro('auto-breaks');
    run = updated(act(run, { type: 'tick' }, recovery(BEGIN + 90 * MIN)));
    const timing = { focusMinutes: 45, shortBreakMinutes: 8, longBreakMinutes: 18, rounds: 5 };
    run = updated(act(run, { type: 'apply-next-round', timing }, recovery(BEGIN + 90 * MIN)));
    expect(run.phase).toMatchObject({ round: 2, durationMs: 45 * MIN, startedAt: null });
    run = updated(act(run, { type: 'set-transitions', transitions: 'fully-automatic' }, recovery(BEGIN + 90 * MIN)));
    expect(act(run, { type: 'tick' }, recovery(BEGIN + 100 * MIN)).kind).toBe('unchanged');
    run = updated(act(run, { type: 'start-phase' }, recovery(BEGIN + 100 * MIN)));
    expect(run.phase).toMatchObject({ round: 2, durationMs: 45 * MIN, startedAt: BEGIN + 100 * MIN });
    expect(run.nextRoundTiming).toBeNull();
    expect(run.config).toMatchObject({ timing });
    expect(run.completed).toHaveLength(1);
  });

  it('does not rewrite the current break or allow an override that would remove the target round', () => {
    const initial = pomodoro('fully-automatic');
    let run = updated(act(initial, { type: 'tick' }, recovery(BEGIN + 26 * MIN)));
    expect(act(run, { type: 'apply-next-round', timing: { ...POMODORO_PRESETS.classic, rounds: 1 } },
      recovery(BEGIN + 26 * MIN)).kind).toBe('unchanged');
    run = updated(act(run, { type: 'apply-next-round', timing: { ...POMODORO_PRESETS.deepWork } },
      recovery(BEGIN + 26 * MIN)));
    expect(run.phase).toMatchObject({ kind: 'short-break', durationMs: 5 * MIN, accumulatedMs: MIN });
    run = updated(act(run, { type: 'tick' }, recovery(BEGIN + 90 * MIN)));
    expect(run.completed[1]).toMatchObject({ activeMs: 50 * MIN, endedAt: BEGIN + 80 * MIN });
  });

  it('keeps recorded end dates stable after a later recovered zone change (V3-07)', () => {
    let run = startFocusTimer('tz', { mode: 'pomodoro', transitions: 'fully-automatic',
      timing: { focusMinutes: 2, shortBreakMinutes: 1, longBreakMinutes: 1, rounds: 2 } },
    Date.UTC(2026, 11, 19, 18, 28), { subject: 'Maths', topic: '' });
    const at = run.phase.resumedAt!;
    run = updated(act(run, { type: 'tick' }, visible(run, 2 * MIN)));
    const review = reviewed(act(run, { type: 'tick' }, {
      kind: 'recovery', epochMs: at + 10 * MIN, awaySinceEpochMs: at,
      dateAt: (epochMs) => new Date(epochMs - 8 * 60 * MIN).toISOString().slice(0, 10),
    }));
    expect(review.rounds.map((r) => [r.studyDate, r.activeMs])).toEqual([['2026-12-20', 2 * MIN], ['2026-12-19', 2 * MIN]]);
  });

  it('measures elapsed time in epoch milliseconds across a DST fall-back', () => {
    // New York moves from 01:59 EDT back to 01:00 EST over this countdown.
    const start = Date.UTC(2026, 10, 1, 5, 58);
    const newYorkDate = (t: number) => {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(t);
      return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
    };
    const run = countdown(5, start);
    const result = reviewed(act(run, { type: 'tick' }, {
      kind: 'recovery', awaySinceEpochMs: start, epochMs: start + 10 * MIN, dateAt: newYorkDate,
    }));
    expect(result.rounds[0]).toMatchObject({ endedAt: start + 5 * MIN, activeMs: 5 * MIN, studyDate: '2026-11-01' });
  });

  it('skip starts an automatic next focus or waits for manual; finishing or skipping long break adds no time', () => {
    for (const mode of ['manual', 'auto-breaks', 'fully-automatic'] as const) {
      const initial = pomodoro(mode);
      const run = updated(act(initial, { type: 'tick' }, recovery(BEGIN + 25 * MIN)));
      expect(reviewed(act(run, { type: 'finish' }, recovery(BEGIN + 26 * MIN))).rounds).toHaveLength(1);
      const nextRun = updated(act(run, { type: 'skip-break' }, recovery(BEGIN + 26 * MIN)));
      expect(nextRun.phase).toMatchObject({ kind: 'focus', round: 2, startedAt: mode === 'fully-automatic' ? BEGIN + 26 * MIN : null });
    }
    const initial = pomodoro('auto-breaks');
    const waitingFinal = { ...initial, phase: { ...initial.phase, kind: 'long-break' as const, startedAt: null, resumedAt: null, durationMs: 15 * MIN } };
    expect(reviewed(act(waitingFinal, { type: 'skip-break' }, recovery(BEGIN + MIN))).rounds).toEqual([]);
  });
});

function recorded(round: number, activeMs: number, subject = 'Maths', studyDate = '2026-12-19'): FocusRound {
  return { round, activeMs, subject, studyDate, topic: '', endedAt: BEGIN, provenance: 'observed', unfinished: false };
}

describe('review never logs time', () => {
  it('groups normalized subjects by date, preserves totals and keeps mixed topics editable (FT-08)', () => {
    const rounds = [recorded(1, 25 * MIN, ' Maths  A'), recorded(2, 25 * MIN, 'maths A'),
      { ...recorded(3, 25 * MIN, 'Science'), topic: 'Optics' }, { ...recorded(4, 25 * MIN, 'Science'), topic: 'Light' },
      recorded(5, 25 * MIN, 'Science', '2026-12-20')];
    const grouped = focusReviewEntries(rounds, 'grouped');
    expect(grouped.entries.map(({ studyDate, minutes, subject, topic }) => [studyDate, minutes, subject, topic])).toEqual([
      ['2026-12-19', 50, 'Maths A', ''], ['2026-12-19', 50, 'Science', ''], ['2026-12-20', 25, 'Science', ''],
    ]);
    expect(focusReviewEntries(rounds, 'separate').proposedMinutes).toBe(grouped.proposedMinutes);
  });

  it('preserves an optional unfinished round and never adds a zero-minute entry (FT-09, FT-10)', () => {
    const initial = pomodoro('fully-automatic');
    const active = updated(act(initial, { type: 'tick' }, recovery(BEGIN + 60 * MIN)));
    const partial = reviewed(act(active, { type: 'finish' }, visible(active, 12 * MIN + 45 * SECOND)));
    const rounds = partial.rounds;
    expect(rounds[2]).toMatchObject({ unfinished: true, activeMs: 12 * MIN + 45 * SECOND });
    expect(focusReviewEntries(rounds, 'grouped').proposedMinutes).toBe(63);
    expect(focusReviewEntries(rounds, 'separate').entries.map((entry) => entry.minutes)).toEqual([25, 25, 13]);
    expect(focusReviewEntries(rounds, 'grouped', new Set([3])).proposedMinutes).toBe(50);
    expect(focusReviewEntries(rounds, 'separate', new Set([3])).proposedMinutes).toBe(50);
    for (const [seconds, proposed] of [[29, 25], [30, 26], [45, 26], [59, 26], [60, 26]] as const) {
      const subset = [recorded(1, 25 * MIN), recorded(2, seconds * SECOND)];
      const result = focusReviewEntries(subset, 'separate');
      expect(result.proposedMinutes).toBe(proposed);
      expect(result.activeMs).toBe(25 * MIN + seconds * SECOND);
      expect(result.entries.map((entry) => entry.minutes)).toEqual(proposed === 25 ? [25] : [25, 1]);
    }
  });

  it.each([[59, 0], [60, 1], [749, 12], [750, 13], [1499, 25]])('rounds %d seconds to %d whole minutes', (seconds, minutes) => {
    expect(focusReviewEntries([recorded(1, seconds * SECOND)], 'grouped')).toMatchObject({ activeMs: seconds * SECOND, proposedMinutes: minutes });
  });

  it('checks daily caps without truncating, splitting dates or changing the proposed result (B2-08, FT-12)', () => {
    const stopwatch = startFocusTimer('open', { mode: 'stopwatch' }, BEGIN, { subject: 'Physics', topic: '' });
    const long = reviewed(act(stopwatch, { type: 'finish' }, visible(stopwatch, 1500 * MIN)));
    const entries = focusReviewEntries(long.rounds, 'grouped');
    expect(entries.proposedMinutes).toBe(1500);
    expect(focusReviewOverCap(entries.entries, [])).toEqual([long.rounds[0]?.studyDate]);
    const current = [{ studyDate: '2026-12-19', minutes: 1420 }];
    expect(focusReviewOverCap([{ studyDate: '2026-12-19', minutes: 20 }], current)).toEqual([]);
    expect(focusReviewOverCap([{ studyDate: '2026-12-19', minutes: 12 }, { studyDate: '2026-12-19', minutes: 13 }], current))
      .toEqual(['2026-12-19']);
  });
});
