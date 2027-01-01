import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FocusWriteAborted, changeProfileFocus, type ProfileFocus, type ProfileFocusCommand } from '../../storage/profileFocus';
import { createFocusSound, type FocusSound } from './focusSound';
import { DEFAULT_COUNTDOWN_MINUTES, anchorFocusClock, readFocusTimer, type FocusAction, type FocusConfig } from '../../domain/focusTimer';
import type { Session } from '../../domain/session';
import type { ProfileCommand, ProfileState } from '../../storage/profileModel';
import { FocusSurface } from './FocusSurface';
import type { ReviewDraft } from '../../storage/reviewDraft';
import { ReviewEditor } from './ReviewEditor';
import './mini-timer.css';

const REVIEW_REMINDER_THRESHOLD = 20;
const NON_TEXT_INPUTS = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);
type Start = Extract<ProfileFocusCommand, { kind: 'start-focus' }>;
interface TimerPort {
  confirmIdle(before: ProfileState): Promise<boolean>;
  read(): ProfileState;
  observed(): { epochMs: number; monotonicMs: number; recovered: boolean };
  subscribe(listener: () => void): () => void;
  submit(command: ProfileCommand): Promise<ProfileState | null>;
}

export function ProfileTimer({ active, pageLabel, timer, publish }: {
  active: boolean; pageLabel: string; timer: TimerPort; publish: (rows: Session[]) => void;
}) {
  const profile = useSyncExternalStore(timer.subscribe, timer.read);
  // Survive study navigation, but never reuse edits after replacement or reset.
  const { generation, drafts } = useMemo(() => ({
    generation: JSON.stringify([profile.stamp.profile, profile.stamp.epoch]),
    drafts: new Map<string, ReviewDraft>(),
  }), [profile.stamp.profile, profile.stamp.epoch]);
  const reviewIds = useMemo(() => profile.focus.pending.filter(item => !item.batch)
    .map(item => item.review.runId), [profile.focus.pending]);
  const subjects = useMemo(() => profile.data.sessions.map(s => s.subject), [profile.data.sessions]);
  const [unsynced, setUnsynced] = useState<Extract<ProfileFocusCommand, { kind: 'advance-focus' }>>();
  const [offer, setOffer] = useState<{ before: ProfileState; command: Start }>();
  const [temporary, setTemporary] = useState<{ focus: ProfileFocus; epochMs: number; monotonicMs: number }>();
  const { run, pending } = temporary?.focus ?? profile.focus;
  const oldest = useMemo(() => {
    if (pending.length < REVIEW_REMINDER_THRESHOLD) return undefined;
    // Restore keeps device reviews first, so list order may differ from age.
    const end = (item: typeof pending[number]) => item.review.rounds.at(-1)?.endedAt ?? Infinity;
    return pending.reduce((first, item) => end(item) < end(first) ? item : first);
  }, [pending]);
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
    const { epochMs: epoch, monotonicMs, recovered } = temporary ? { ...temporary, recovered: false } : timer.observed();
    const elapsed = run.phase.accumulatedMs + (run.phase.resumedAt === null ? 0 : Math.max(0, epoch - run.phase.resumedAt));
    return { anchor: anchorFocusClock(run, epoch, monotonicMs, elapsed),
      overdue: recovered && run.phase.durationMs !== null && elapsed >= run.phase.durationMs,
      checkElapsed: recovered && readFocusTimer(run, { kind: 'recovery', epochMs: epoch }).checkElapsed };
  }, [run, timer, temporary]);
  useEffect(() => {
    if (!running) return;
    const update = () => { setNow({ epochMs: Date.now(), monotonicMs: performance.now() }); };
    const interval = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', update); };
  }, [running]);
  const projection = run && clock ? readFocusTimer(run, unsynced?.action.type === 'pause' ? unsynced.reading : {
    kind: 'visible', anchor: clock.anchor, checkElapsed: clock.checkElapsed, monotonicMs: Math.max(now.monotonicMs, clock.anchor.monotonicMs), epochMs: now.monotonicMs < clock.anchor.monotonicMs ? clock.anchor.epochMs : now.epochMs,
  }) : null;

  async function submit(command: ProfileCommand) {
    if (flight.current || timer.read() !== profile || (unsynced && command !== unsynced)) return false;
    flight.current = true;
    setBusy(true);
    setMessage(undefined);
    const chime = () => {
      if (command.kind === 'advance-focus' && command.action.type === 'tick' && settings.sound && !clock?.overdue) {
        const player = sound.current ??= createFocusSound();
        void player.play().then(ok => { if (player === sound.current) setAudioBlocked(!ok); });
      }
    };
    try {
      if (temporary) {
        if (command.kind !== 'advance-focus' && command.kind !== 'cancel-focus' && command.kind !== 'discard-review') return false;
        const focus = changeProfileFocus(temporary.focus, command);
        if (!focus) return false;
        setTemporary(focus.run || focus.pending.length ? { focus, epochMs: Date.now(), monotonicMs: performance.now() } : undefined);
        if (!focus.run) setSetup(false);
        chime();
        return true;
      }
      const saved = await timer.submit(command);
      if (!saved) throw Error();
      setUnsynced(undefined);
      chime();
      if (command.kind === 'focus-settings' && command.settings.timing && run
        && JSON.stringify(command.settings.timing) !== JSON.stringify(settings.timing)) {
        setMessage('Timing saved for the next Pomodoro cycle.');
      }
      if (command.kind === 'advance-focus' && command.action.type === 'apply-next-round'
        && saved.focus.run?.nextRoundTiming) setMessage('Timing saved for the next focus round.');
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
    } catch (error) {
      if (error instanceof FocusWriteAborted && command.kind === 'advance-focus') {
        setUnsynced(command);
        setBlocked(key);
        return false;
      }
      if (error instanceof FocusWriteAborted && command.kind === 'start-focus'
        && await timer.confirmIdle(profile).catch(() => false)) {
        setOffer({ before: profile, command });
        return false;
      }
      // A retry can itself become uncertain. Only a definite abort above
      // authorizes resubmitting the original action.
      if (command === unsynced) setUnsynced(undefined);
      setBlocked(key);
      setMessage('Change unconfirmed. Check your entries and reload to verify the saved profile before retrying.');
      return false;
    } finally { flight.current = false; setBusy(false); }
  }
  function act(action: FocusAction) {
    if (!run || !clock) return;
    if (settings.sound && (action.type === 'resume' || action.type === 'start-phase')) enableAudio();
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
  const waiting = projection?.state === 'waiting';
  const status = unsynced?.action.type === 'pause' ? 'Pause not saved ' + time : waiting ? phase + ' ready'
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
  // The mini timer stays mounted while a text field is focused; CSS hides it at narrow widths only.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (active) return;
    let task: number | undefined;
    const sync = () => {
      const el = document.activeElement;
      setTyping(el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable)
        || (el instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(el.type)));
    };
    // Defer on blur so moving between fields never flashes the bar.
    const onOut = () => { clearTimeout(task); task = window.setTimeout(sync, 0); };
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', onOut);
    return () => { clearTimeout(task); document.removeEventListener('focusin', sync); document.removeEventListener('focusout', onOut); };
  }, [active]);
  const retry = unsynced && <div role="alert">
    <p>Timer change not saved. Retry to apply it at the original time. Reloading loses this change.</p>
    <button type="button" className="text-button" disabled={busy} onClick={() => void submit(unsynced)}>Retry</button>
  </div>;
  if (offer) return <section className="focus-candidate-panel" aria-label="Temporary session">
    <h2>Temporary session</h2>
    <p role="alert">Your progress cannot be saved on this device. Closing or refreshing this tab will lose your session.</p>
    <p>Other tabs cannot coordinate this timer. It cannot add time to History.</p>
    <button type="button" className="primary-button" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        if (!await timer.confirmIdle(offer.before)) throw Error();
        const epochMs = Date.now();
        const focus = changeProfileFocus({ run: null, pending: [] }, { ...offer.command, epochMs });
        if (!focus?.run) throw Error();
        setTemporary({ focus, epochMs, monotonicMs: performance.now() });
      } catch {
        setMessage('Unable to verify the saved timer. Reload to check the profile.');
      } finally { setBusy(false); setOffer(undefined); }
    }}>Continue without saving</button>
    <button type="button" className="text-button" disabled={busy} onClick={() => {
      setOffer(undefined);
      if (profile === offer.before) void submit({ ...offer.command, epochMs: Date.now() });
      else setMessage('The profile changed. Check the saved timer before starting.');
    }}>Retry</button>
    <button type="button" className="text-button" disabled={busy} onClick={() => setOffer(undefined)}>Cancel</button>
  </section>;
  if (!active) {
    const shortcut = pageLabel === 'Dashboard' && !run && !temporary;
    const duration = run?.phase.durationMs;
    const elapsedPercent = projection && duration != null && duration > 0
      ? 100 * projection.activeMs / duration : null;
    if (!shortcut && !run && !pending.length && !message) return null;
    return <aside className="profile-mini" data-typing={typing || undefined} aria-label="Focus timer">
      {retry}
      {temporary && <p>Temporary session. Closing or refreshing this tab loses the timer. Other tabs cannot coordinate it.</p>}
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
      {run && <button type="button" disabled={busy || !!unsynced} className="text-button"
        onClick={() => act(waiting ? { type: 'start-phase' } : { type: running ? 'pause' : 'resume' })}>
        {waiting ? 'Start ' + phase.toLowerCase() : running ? 'Pause' : 'Resume'}</button>}
      {elapsedPercent !== null && <div className="profile-mini__track" role="progressbar"
        aria-label={phase + ' time elapsed'} aria-valuenow={Math.round(elapsedPercent * 100) / 100}>
        <span style={{ width: elapsedPercent + '%' }} />
      </div>}
      {message && <p role="status">{message}</p>}
    </aside>;
  }
  const finished = !run && !setup ? draft : undefined;
  return <FocusSurface key={generation} reviewDrafts={drafts} reviewIds={reviewIds} timeFormat={profile.workspace?.preferences?.formats.time} retry={retry} temporary={!!temporary} expandOnMount={!!run && run.id === expandRun} settings={temporary ? undefined : settings}
    soundBlocked={audioBlocked} onSettings={next => {
      if (next.sound && !settings.sound) enableAudio();
      void submit({ kind: 'focus-settings', settings: next });
    }} subjects={subjects} presets={temporary ? undefined : profile.presets ?? { items: [], pins: [] }} manage={submit} controller={{
    run, projection, busy: busy || !!unsynced, message, pending: finished?.review ?? null, pendingMode: finished?.mode,
    generation: profile.stamp.revision, act, manualCompletion: !unsynced && due && blocked === key,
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
  }} count={pending.length} newTimer={temporary ? undefined : () => setSetup(true)}
    review={!temporary && draft && <>
      {oldest && <p>Review or discard the oldest session when ready. You can still start a timer.</p>}
      {pending.length > 1 && <label>Pending review <select value={draft.review.runId}
        disabled={busy} onChange={event => setSelected(event.target.value)}>
        {pending.map((item, i) => <option key={item.review.runId} value={item.review.runId}>
          {i + 1}. {item === oldest && 'Review or discard - '}{item.review.rounds[0]?.subject || item.mode} {item.review.rounds[0]?.studyDate}
        </option>)}
      </select></label>}
      <DiscardReview key={'discard-' + draft.review.runId} busy={busy || !!unsynced}
        discard={() => submit({ kind: 'discard-review', id: draft.review.runId, confirm: true })} />
      <ReviewEditor key={draft.review.runId} draft={draft} sessions={profile.data.sessions} busy={busy} onCommand={submit} />
    </>} />;
}

function DiscardReview({ busy, discard }: { busy: boolean; discard: () => Promise<boolean> }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? <div role="group" aria-label="Discard this review">
    <p>Remove this pending review? Your timer and History will stay unchanged.</p>
    <button type="button" className="text-button" disabled={busy} onClick={() => setConfirm(false)}>Keep review</button>
    <button type="button" className="danger-button primary-button" disabled={busy}
      onClick={() => void discard()}>Confirm discard review</button>
  </div> : <button type="button" className="text-button" disabled={busy}
    onClick={() => setConfirm(true)}>Discard review</button>;
}
