import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { anchorFocusClock, readFocusTimer, type FocusAction, type FocusConfig } from '../../domain/focusTimer';
import type { Session } from '../../domain/session';
import type { ProfileCommand, ProfileState } from '../../storage/profileModel';
import { FocusSurface } from './FocusSurface';
import { ReviewEditor } from './ReviewEditor';

interface TimerPort {
  read(): ProfileState;
  observed(): { epochMs: number; monotonicMs: number; recovered: boolean };
  subscribe(listener: () => void): () => void;
  submit(command: ProfileCommand): Promise<ProfileState | null>;
}

export function ProfileTimer({ active, timer, publish }: {
  active: boolean; timer: TimerPort; publish: (rows: Session[]) => void;
}) {
  const profile = useSyncExternalStore(timer.subscribe, timer.read);
  const { run, pending } = profile.focus;
  const [busy, setBusy] = useState(false);
  const flight = useRef(false);
  const [message, setMessage] = useState<string>();
  const [blocked, setBlocked] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [setup, setSetup] = useState(false);
  const draft = pending.find(item => item.review.runId === selected) ?? pending[0];
  const [now, setNow] = useState<{ epochMs: number; monotonicMs: number }>(timer.observed);
  const running = run?.phase.resumedAt != null;
  const key = run ? run.id + '/' + run.revision : '';
  const clock = useMemo(() => {
    if (!run) return null;
    const { epochMs: epoch, monotonicMs, recovered } = timer.observed();
    const elapsed = run.phase.accumulatedMs + (run.phase.resumedAt === null ? 0 : Math.max(0, epoch - run.phase.resumedAt));
    return { anchor: anchorFocusClock(run, epoch, monotonicMs, elapsed),
      overdue: recovered && run.phase.durationMs !== null && elapsed >= run.phase.durationMs,
      checkElapsed: recovered && readFocusTimer(run, { kind: 'recovery', epochMs: epoch }).checkElapsed };
  }, [run, timer]);
  useEffect(() => {
    if (!running) return;
    const update = () => { if (!document.hidden) setNow({ epochMs: Date.now(), monotonicMs: performance.now() }); };
    const interval = window.setInterval(update, 250);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', update); };
  }, [running]);
  const projection = run && clock ? readFocusTimer(run, {
    kind: 'visible', anchor: clock.anchor, checkElapsed: clock.checkElapsed, monotonicMs: Math.max(now.monotonicMs, clock.anchor.monotonicMs), epochMs: now.monotonicMs < clock.anchor.monotonicMs ? clock.anchor.epochMs : now.epochMs,
  }) : null;

  async function submit(command: ProfileCommand) {
    if (flight.current || timer.read() !== profile) return false;
    flight.current = true;
    setBusy(true);
    setMessage(undefined);
    try {
      const saved = await timer.submit(command);
      if (!saved) throw Error();
      if (command.kind === 'keep-review') setMessage('Draft saved. History is unchanged.');
      if (command.kind === 'confirm-review') {
        publish([...saved.data.sessions]);
        setMessage('Saved to History.');
      }
      if (run && !saved.focus.run) {
        setSelected(run.id);
        setSetup(false);
      }
      setBlocked(undefined);
      return true;
    } catch {
      setBlocked(key);
      setMessage('Change unconfirmed. Check your entries and reload to verify the saved profile before retrying.');
      return false;
    } finally { flight.current = false; setBusy(false); }
  }
  function act(action: FocusAction) {
    if (!run || !clock) return;
    void submit({ kind: 'advance-focus', id: run.id, revision: run.revision, action,
      reading: clock.overdue ? { kind: 'recovery', epochMs: Date.now() }
        : { anchor: clock.anchor, checkElapsed: clock.checkElapsed, kind: 'visible', epochMs: Date.now(), monotonicMs: performance.now() } });
  }
  const due = projection?.state === 'running' && projection.remainingMs === 0;
  useEffect(() => {
    if (!due || blocked === key || busy || document.hidden) return;
    const task = setTimeout(() => act({ type: 'tick' }), 0);
    return () => clearTimeout(task);
  });
  if (!active) {
    if (!run && !pending.length) return null;
    const seconds = Math.ceil((projection?.remainingMs ?? projection?.activeMs ?? 0) / 1000);
    return <aside className="profile-mini" aria-label="Focus timer">
      <a href="#/focus">{run ? 'Focus ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
        : 'Review Focus (' + pending.length + ')'}</a>
      {run && projection?.state !== 'waiting' && <button disabled={busy} className="text-button"
        onClick={() => act({ type: running ? 'pause' : 'resume' })}>{running ? 'Pause' : 'Resume'}</button>}
      {message && <p role="status">{message}</p>}
    </aside>;
  }
  const finished = !run && !setup ? draft : undefined;
  return <FocusSurface presets={profile.presets ?? { items: [], pins: [] }} manage={submit} controller={{
    run, projection, busy, message, pending: finished?.review ?? null, pendingMode: finished?.mode,
    generation: profile.stamp.revision, act, manualCompletion: due && blocked === key,
    confirmCompletion: () => act({ type: 'tick' }),
    start(config: FocusConfig, topic) {
      void submit({ kind: 'start-focus', id: crypto.randomUUID(), config, epochMs: Date.now(),
        subject: topic.subject.trim(), topic: topic.topic.trim() });
    },
    discard() {
      if (run) void submit({ kind: 'cancel-focus', id: run.id, revision: run.revision, confirm: true });
      else if (draft) void submit({ kind: 'discard-review', id: draft.review.runId, confirm: true });
    },
  }} count={pending.length} newTimer={() => setSetup(true)}
    review={draft && <>
      {pending.length > 1 && <label>Pending review <select value={draft.review.runId}
        disabled={busy} onChange={event => setSelected(event.target.value)}>
        {pending.map((item, i) => <option key={item.review.runId} value={item.review.runId}>
          {i + 1}. {item.review.rounds[0]?.subject || item.mode} {item.review.rounds[0]?.studyDate}
        </option>)}
      </select></label>}
      <ReviewEditor key={draft.review.runId} draft={draft} sessions={profile.data.sessions} busy={busy} onCommand={submit} />
    </>} />;
}
