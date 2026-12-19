import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createFocusSound, type FocusSound } from './focusSound';
import { DEFAULT_COUNTDOWN_MINUTES, anchorFocusClock, readFocusTimer, type FocusAction, type FocusConfig } from '../../domain/focusTimer';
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

export function ProfileTimer({ active, pageLabel, timer, publish }: {
  active: boolean; pageLabel: string; timer: TimerPort; publish: (rows: Session[]) => void;
}) {
  const profile = useSyncExternalStore(timer.subscribe, timer.read);
  const subjects = useMemo(() => profile.data.sessions.map(s => s.subject), [profile.data.sessions]);
  const { run, pending } = profile.focus;
  const [busy, setBusy] = useState(false);
  const settings = profile.settings ?? { sound: false, destination: 'focus' };
  const sound = useRef<FocusSound | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [expandRun, setExpandRun] = useState<string>();
  useEffect(() => () => { sound.current?.dispose(); sound.current = null; }, []);
  function enableAudio() {
    const player = sound.current ??= createFocusSound();
    void player.unlock().then(ok => { if (player === sound.current) setAudioBlocked(!ok); });
  }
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
    const interval = window.setInterval(update, 1000);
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
      if (command.kind === 'advance-focus' && command.action.type === 'tick' && settings.sound && !clock?.overdue) {
        const player = sound.current ??= createFocusSound();
        void player.play().then(ok => { if (player === sound.current) setAudioBlocked(!ok); });
      }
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
  const seconds = projection?.remainingMs == null ? Math.floor((projection?.activeMs ?? 0) / 1000)
    : Math.ceil(projection.remainingMs / 1000);
  const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const phase = run?.phase.kind === 'focus' ? 'Focus' : 'Break';
  const status = projection?.state === 'waiting' ? phase + ' ready'
    : (running ? '' : 'Paused ') + phase + ' ' + time;
  const cue = run ? status : pending.length ? 'Focus complete' : '';
  useEffect(() => {
    document.title = (cue ? cue + ' | ' : '') + pageLabel + ' \u00b7 Tally';
  }, [cue, pageLabel]);
  useEffect(() => {
    if (active && expandRun) {
      const clear = setTimeout(() => setExpandRun(undefined), 0);
      return () => clearTimeout(clear);
    }
  }, [active, expandRun]);
  if (!active) {
    const shortcut = pageLabel === 'Dashboard' && !run;
    if (!shortcut && !run && !pending.length) return null;
    return <aside className="profile-mini" aria-label="Focus timer">
      {shortcut && <button type="button" className="text-button" disabled={busy} onClick={async () => {
        const id = crypto.randomUUID();
        if (settings.sound) enableAudio();
        if (!await submit({ kind: 'start-focus', id, config: { mode: 'countdown', minutes: DEFAULT_COUNTDOWN_MINUTES },
          epochMs: Date.now(), subject: '', topic: '' })) return;
        if (settings.destination === 'fullscreen') setExpandRun(id);
        if (settings.destination !== 'mini') window.location.hash = '#/focus';
      }}>Start focus</button>}
      {(run || pending.length > 0) && <a href="#/focus">{run ? status
        : 'Review Focus (' + pending.length + ')'}</a>}
      {run && projection?.state !== 'waiting' && <button disabled={busy} className="text-button"
        onClick={() => act({ type: running ? 'pause' : 'resume' })}>{running ? 'Pause' : 'Resume'}</button>}
      {message && <p role="status">{message}</p>}
    </aside>;
  }
  const finished = !run && !setup ? draft : undefined;
  return <FocusSurface expandOnMount={!!run && run.id === expandRun} settings={settings}
    soundBlocked={audioBlocked} onSettings={next => {
      if (next.sound && !settings.sound) enableAudio();
      void submit({ kind: 'focus-settings', settings: next });
    }} subjects={subjects} presets={profile.presets ?? { items: [], pins: [] }} manage={submit} controller={{
    run, projection, busy, message, pending: finished?.review ?? null, pendingMode: finished?.mode,
    generation: profile.stamp.revision, act, manualCompletion: due && blocked === key,
    confirmCompletion: () => act({ type: 'tick' }),
    start(config: FocusConfig, topic) {
      if (settings.sound && config.mode !== 'stopwatch') enableAudio();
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
