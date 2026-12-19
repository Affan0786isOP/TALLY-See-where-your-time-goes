import { useCallback, useEffect, useRef, useState } from 'react';
import { anchorFocusClock, readFocusTimer, transitionFocusTimer, startFocusTimer,
  type FocusAction, type FocusClockAnchor, type FocusConfig } from '../../domain/focusTimer';
import { createFocusTimerStore, sameFocusAuthority, type FocusPayload, type FocusSnapshot } from '../../storage/focusTimerStore';

type Time = { epochMs: number; monotonicMs: number };
const readTime = (): Time => ({ epochMs: Date.now(), monotonicMs: performance.now() });
type Mounted = { snapshot: FocusSnapshot; anchor: FocusClockAnchor | null; checkElapsed: boolean };
type Status = 'loading' | 'ready' | 'failed';

export function useFocusCandidate() {
  const [store] = useState(() => {
    let factory: IDBFactory | undefined;
    try { factory = window.indexedDB; } catch { /* Browser may deny access. */ }
    return createFocusTimerStore(factory);
  });
  const [status, setStatus] = useState<Status>('loading');
  const [mounted, setMounted] = useState<Mounted | null>(null);
  const known = useRef<Mounted | null>(null);
  const [reading, setReading] = useState(readTime);
  const alive = useRef(false);
  const flight = useRef(false);
  const refreshFlight = useRef(false);
  const explicitReadRequired = useRef(false);
  const [blockedAutomaticGeneration, setBlockedAutomaticGeneration] = useState<number>();
  const requestFence = useRef(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const adopt = useCallback((snapshot: FocusSnapshot, observedAt = readTime(), local = false) => {
    // A late read cannot undo a committed newer command. If storage truly
    // moved backwards, no stale command can pass the transaction fence.
    if (known.current && snapshot.generation <= known.current.snapshot.generation) return;
    const run = snapshot.data.kind === 'active' ? snapshot.data.run : null;
    const recovered = run && !local ? readFocusTimer(run, { kind: 'recovery', epochMs: observedAt.epochMs }) : null;
    // The display projection is capped at a phase deadline. The anchor is
    // not: reconciliation still needs overdue time to place the real deadline
    // and process an automatic successor phase after a browser restart.
    const recoveredActive = run && !local && run.phase.resumedAt !== null
      ? run.phase.accumulatedMs + Math.max(0, observedAt.epochMs - run.phase.resumedAt) : undefined;
    const anchor = run ? anchorFocusClock(run, observedAt.epochMs, observedAt.monotonicMs, recoveredActive) : null;
    const next = { snapshot, anchor, checkElapsed: recovered?.checkElapsed ?? false };
    known.current = next;
    setMounted(next);
    setReading(observedAt);
  }, []);
  const refresh = useCallback(async (explicit = false) => {
    if (refreshFlight.current || flight.current || (explicitReadRequired.current && !explicit)) return;
    refreshFlight.current = true;
    const frame = requestFence.current;
    try {
      const result = await store.read();
      if (!alive.current || frame !== requestFence.current) return;
      if (result.status !== 'committed' || (known.current && result.value.generation <= known.current.snapshot.generation
        && !sameFocusAuthority(result.value, known.current.snapshot))) {
        explicitReadRequired.current = true;
        if (result.status === 'read-timeout') setMessage('The Focus storage check took too long. Retry when ready.');
        setStatus('failed');
        return;
      }
      adopt(result.value);
      explicitReadRequired.current = false;
      if (explicit) setMessage(undefined);
      setStatus('ready');
    } finally {
      refreshFlight.current = false;
    }
  }, [adopt, store]);
  useEffect(() => {
    alive.current = true;
    const refreshVisible = () => { if (document.visibilityState !== 'hidden') void refresh(); };
    const readInterval = window.setInterval(refreshVisible, 2000);
    window.addEventListener('focus', refreshVisible);
    window.addEventListener('pageshow', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    void refresh();
    return () => {
      alive.current = false;
      window.clearInterval(readInterval);
      window.removeEventListener('focus', refreshVisible);
      window.removeEventListener('pageshow', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [refresh]);

  const command = useCallback(async (
    expected: FocusSnapshot,
    change: (current: FocusPayload, observedAt: Time) => FocusPayload | null,
  ) => {
    if (flight.current || status !== 'ready') return;
    flight.current = true;
    requestFence.current += 1;
    setBusy(true);
    setMessage(undefined);
    let observedAt = readTime();
    try {
      const result = await store.update(expected, current => {
        observedAt = readTime(); // sample inside the checked transaction, not when enqueued
        return change(current, observedAt);
      });
      if (!alive.current) return;
      if (result.status !== 'committed') {
        explicitReadRequired.current = true;
        setBlockedAutomaticGeneration(expected.generation);
        setMessage('Focus did not confirm the change. Check storage before trying again.');
        setStatus('failed');
        return;
      }
      adopt(result.value.snapshot, observedAt, result.value.kind === 'applied');
      if (result.value.kind === 'stale') setMessage('Focus changed in another tab. Review the current timer before trying again.');
    } finally {
      flight.current = false;
      if (alive.current) setBusy(false);
    }
  }, [adopt, status, store]);

  const act = useCallback((action: FocusAction, expected?: number) => {
    if (expected !== undefined && mounted?.snapshot.generation !== expected) return;
    if (!mounted?.anchor || mounted.snapshot.data.kind !== 'active') return;
    const anchor = mounted.anchor;
    void command(mounted.snapshot, (state, observedAt) => {
      if (state.kind !== 'active') return null;
      const next = transitionFocusTimer(state.run, anchor, action, {
        kind: 'visible', ...observedAt, anchor, checkElapsed: mounted.checkElapsed,
      });
      if (next.kind === 'updated') return { kind: 'active', run: next.run };
      if (next.kind === 'review') return { kind: 'pending', mode: state.run.config.mode, review: next.review };
      return null;
    });
  }, [command, mounted]);
  const run = mounted?.snapshot.data.kind === 'active' ? mounted.snapshot.data.run : null;
  const running = run?.phase.resumedAt != null;
  useEffect(() => {
    if (!running) return;
    const updateClock = () => { if (document.visibilityState !== 'hidden') setReading(readTime()); };
    const interval = window.setInterval(updateClock, 250);
    document.addEventListener('visibilitychange', updateClock);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', updateClock);
    };
  }, [running]);
  const projection = run && mounted?.anchor
    ? readFocusTimer(run, { kind: 'visible', ...reading, anchor: mounted.anchor, checkElapsed: mounted.checkElapsed })
    : null;
  const shouldComplete = projection?.state === 'running' && projection.remainingMs === 0;
  const manualCompletion = shouldComplete && mounted?.snapshot.generation === blockedAutomaticGeneration;
  useEffect(() => {
    if (shouldComplete && !manualCompletion && !busy && status === 'ready' && document.visibilityState !== 'hidden') {
      // Coalesce with concurrent tab transitions through the version fence.
      const task = window.setTimeout(() => act({ type: 'tick' }), 0);
      return () => window.clearTimeout(task);
    }
  }, [act, busy, manualCompletion, shouldComplete, status]);

  return {
    status, busy, message, run, projection, manualCompletion,
    confirmCompletion: () => act({ type: 'tick' }), generation: mounted?.snapshot.generation, refresh: () => void refresh(true), act,
    pending: mounted?.snapshot.data.kind === 'pending' ? mounted.snapshot.data.review : null,
    pendingMode: mounted?.snapshot.data.kind === 'pending' ? mounted.snapshot.data.mode : undefined,
    start(config: FocusConfig, topic: { subject: string; topic: string }) {
      if (!mounted || mounted.snapshot.data.kind !== 'idle') return;
      if (typeof crypto?.randomUUID !== 'function') {
        setMessage('Focus requires a secure browser context to start.');
        return;
      }
      const id = crypto.randomUUID();
      void command(mounted.snapshot, (current, at) => current.kind === 'idle'
        ? { kind: 'active', run: startFocusTimer(id, config, at.epochMs, topic) } : null);
    },
    discard(expected: number | undefined) {
      if (!mounted || mounted.snapshot.generation !== expected || mounted.snapshot.data.kind === 'idle') return;
      void command(mounted.snapshot, current => current.kind === 'idle' ? null : { kind: 'idle' });
    },
  };
}
