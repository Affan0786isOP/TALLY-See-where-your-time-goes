import type { FocusSettings } from '../../storage/profileModel';
import type { ReviewDraft } from '../../storage/reviewDraft';
import { FocusEstimate } from './FocusEstimate';
import { FocusSubjectPicker } from './FocusSubjectPicker';
import { normalizeSubject } from '../../domain/entry';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_COUNTDOWN_MINUTES, nextFocusRound, POMODORO_PRESETS, type PomodoroTiming, type PomodoroTransitions } from '../../domain/focusTimer';
import { transitions as choices } from './transitionChoices';
import { FocusWorkspace, type FocusMode, type FocusWorkspaceAction, type FocusWorkspaceProps } from './FocusWorkspace';
import type { useFocusCandidate } from './useFocusCandidate';
import { PresetManager } from './PresetManager';
import { BUILTIN_ROUTINES, type FocusPreset, type FocusPresets, type PresetCommand } from '../../domain/focusPresets';
import type { FocusConfig } from '../../domain/focusTimer';
import { FocusTimingForm } from './FocusTimingForm';
import { ReviewDraftScope } from './ReviewEditor';

type Panel = 'topic' | 'presets' | 'settings' | 'all-settings' | 'transitions' | 'review' | 'discard';
const presetLabels = { classic: 'Classic', deepWork: 'Deep work', quickRevision: 'Quick revision' };

type Controller = Omit<ReturnType<typeof useFocusCandidate>, 'status' | 'refresh'>;
export function FocusSurface({ controller, review, reviewIds, reviewDrafts, count, newTimer, presets, manage, subjects = [], settings, soundBlocked, onSettings, expandOnMount, temporary, retry, timeFormat }: {
  reviewIds?: readonly string[];
  reviewDrafts?: Map<string, ReviewDraft>;
  retry?: React.ReactNode;
  temporary?: boolean;
  timeFormat?: '12h' | '24h';
  settings?: FocusSettings; soundBlocked?: boolean; onSettings?: (next: FocusSettings) => void;
  expandOnMount?: boolean;
  subjects?: readonly string[];
  presets?: FocusPresets; manage?: (command: PresetCommand) => Promise<boolean>;
  controller: Controller; review?: React.ReactNode; count?: number; newTimer?: () => void;
}) {
  const [estimateTime, setEstimateTime] = useState(Date.now);
  const estimating = !controller.run && !controller.pending && !!newTimer;
  useEffect(() => {
    if (!estimating) return;
    const update = () => { if (!document.hidden) setEstimateTime(Date.now()); };
    const refresh = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(refresh);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, [estimating]);
  const [mode, setMode] = useState<FocusMode>('countdown');
  const [duration, setDuration] = useState(String(DEFAULT_COUNTDOWN_MINUTES));
  const [override, setTransitions] = useState<PomodoroTransitions | null>(null);
  const transitions = override ?? settings?.transitions ?? null;
  const moreSettings = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);
  const [customTiming, setTiming] = useState<PomodoroTiming>();
  const timing = customTiming ?? settings?.timing ?? POMODORO_PRESETS.classic;
  const [topic, setTopic] = useState({ subject: '', topic: '' });
  const [editingTopic, setEditingTopic] = useState(topic);
  const [started, setStarted] = useState(controller.run?.id);
  if (started !== controller.run?.id) {
    setStarted(controller.run?.id);
    if (controller.run) { setTiming(undefined); setTopic({ subject: '', topic: '' }); setTransitions(null); }
  }
  const opener = useRef<HTMLElement | null>(null);
  const [panel, setPanel] = useState<{ kind: Panel; generation: number | undefined }>();
  const openPanel = (kind: Panel) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPanel({ kind, generation: controller.generation });
  };
  const stalePanel = panel !== undefined && panel.generation !== controller.generation && !(newTimer && (panel.kind === 'review' || panel.kind === 'presets' || panel.kind === 'settings' || panel.kind === 'all-settings'));
  const [expanded, setExpanded] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<string>();
  const button = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const nativeFullscreenRef = useRef(false);
  const wasExpandedRef = useRef(false);
  useEffect(() => {
    if (returning.current && panel?.kind === 'settings') moreSettings.current?.focus();
    else if (panel) panelRef.current?.focus();
    returning.current = false;
  }, [panel]);
  useEffect(() => {
    if (document.activeElement === document.body) {
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
  }, []);

  const exitFullscreen = () => {
    setFullscreenNotice(undefined);
    setExpanded(false);
    if (document.fullscreenElement === workspaceRef.current && typeof document.exitFullscreen === 'function') {
      nativeFullscreenRef.current = false;
      try {
        void Promise.resolve(document.exitFullscreen()).catch(() => {});
      } catch {
        // Ignore exitFullscreen errors when already exiting.
      }
    } else {
      nativeFullscreenRef.current = false;
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      const isNative = Boolean(workspaceRef.current && document.fullscreenElement === workspaceRef.current);
      if (isNative) {
        nativeFullscreenRef.current = true;
        setFullscreenNotice(undefined);
        setExpanded(true);
      } else if (nativeFullscreenRef.current) {
        nativeFullscreenRef.current = false;
        setExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
      exitFullscreen();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  useEffect(() => {
    if (wasExpandedRef.current && !expanded && !panel) {
      // Dashboard auto-entry has no local opener. Wait for the toggle to be enabled.
      if (controller.busy) return;
      workspaceRef.current?.querySelector<HTMLButtonElement>('.focus-workspace__top-controls button')
        ?.focus({ preventScroll: true });
    }
    wasExpandedRef.current = expanded;
  }, [expanded, controller.busy, panel]);

  const { run, pending, projection } = controller;
  const liveMode = run?.config.mode ?? controller.pendingMode ?? mode;
  const minutes = /^[0-9]{1,3}$/.test(duration) ? Number(duration) : NaN;
  const validMinutes = Number.isInteger(minutes) && minutes >= 1 && minutes <= 240;
  const setupSeconds = mode === 'countdown' ? (validMinutes ? minutes : DEFAULT_COUNTDOWN_MINUTES) * 60
    : mode === 'pomodoro' ? timing.focusMinutes * 60 : undefined;
  const totalSeconds = run ? run.phase.durationMs === null ? undefined : run.phase.durationMs / 1000 : setupSeconds;
  const state: FocusWorkspaceProps['state'] = run && projection
    ? projection.state === 'waiting' ? {
      kind: 'waiting', nextPhase: run.phase.kind,
      completedPhase: run.phase.kind === 'focus' ? 'short-break' : 'focus',
    } : { kind: projection.state, phase: run.phase.kind }
    : { kind: pending ? 'finished' : 'idle' };
  const seconds = projection ? projection.remainingMs === null ? Math.floor(projection.activeMs / 1000)
    : Math.ceil(projection.remainingMs / 1000) : pending ? 0 : totalSeconds ?? 0;
  const pomodoro = run?.config.mode === 'pomodoro' ? {
    round: run.phase.round, rounds: run.config.timing.rounds, transition: run.config.transitions,
  } : liveMode === 'pomodoro' ? { round: 1, rounds: timing.rounds, transition: transitions } : undefined;
  const closePanel = () => {
    if (panel?.kind === 'all-settings') {
      returning.current = true;
      setPanel({ kind: 'settings', generation: controller.generation });
      return;
    }
    setPanel(undefined);
    const target = opener.current;
    requestAnimationFrame(() => (target?.isConnected ? target : button.current)?.focus());
  };
  const selectTransition = (transition: PomodoroTransitions) => {
    if (run?.config.mode === 'pomodoro') controller.act({ type: 'set-transitions', transitions: transition });
    else if (settings && onSettings) {
      setTransitions(null);
      onSettings({ ...settings, transitions: transition });
    } else setTransitions(transition);
  };

  const config: FocusConfig | null = mode === 'stopwatch' ? { mode }
    : mode === 'countdown' ? validMinutes ? { mode, minutes } : null
    : transitions ? { mode, transitions, timing } : null;
  function chooseBuiltin(next: PomodoroTiming) {
    if (run || pending) return;
    setMode('pomodoro');
    setTiming(next);
    setTopic({ subject: '', topic: '' });
    closePanel();
  }
  function choosePreset(preset: FocusPreset) {
    if (run || pending) return;
    const settings = preset.config;
    setMode(settings.mode);
    setTopic({ subject: preset.subject, topic: '' });
    if (settings.mode === 'pomodoro') {
      setTransitions(settings.transitions);
      setTiming(settings.timing);
    }
    if (settings.mode === 'countdown') setDuration(String(settings.minutes));
    closePanel();
  }
  const handle = (action: FocusWorkspaceAction) => {
    if (controller.busy && action.type !== 'exit-fullscreen') return;
    switch (action.type) {
      case 'start':
        if (config) controller.start(config, topic);
        break;
      case 'pause': case 'resume': case 'finish': case 'skip-break': controller.act({ type: action.type }); break;
      case 'start-break': case 'start-focus': controller.act({ type: 'start-phase' }); break;
      case 'mode': if (!pending) setMode(action.mode); break;
      case 'duration': setDuration(action.value.slice(0, 16)); break;
      case 'transition': selectTransition(action.transition); break;
      case 'quick-settings': if (expanded) exitFullscreen(); openPanel('settings'); break;
      case 'transitions': if (expanded) exitFullscreen(); openPanel('transitions'); break;
      case 'edit-subject':
        if (expanded) exitFullscreen();
        setEditingTopic(run?.topic ?? topic);
        openPanel('topic');
        break;
      case 'presets': if (!pending) openPanel('presets'); break;
      case 'review': case 'pending-reviews': if (expanded) exitFullscreen(); openPanel('review'); break;
      case 'fullscreen': {
        setFullscreenNotice(undefined);
        const target = workspaceRef.current;
        if (!target || document.fullscreenEnabled === false || typeof target.requestFullscreen !== 'function') {
          nativeFullscreenRef.current = false;
          setFullscreenNotice('Browser fullscreen is unavailable. Showing expanded focus view.');
          setExpanded(true);
          break;
        }
        try {
          nativeFullscreenRef.current = true;
          setExpanded(true);
          void Promise.resolve(target.requestFullscreen()).catch(() => {
            nativeFullscreenRef.current = false;
            setFullscreenNotice('Browser fullscreen was blocked. Showing expanded focus view.');
            setExpanded(true);
          });
        } catch {
          nativeFullscreenRef.current = false;
          setFullscreenNotice('Browser fullscreen was blocked. Showing expanded focus view.');
          setExpanded(true);
        }
        break;
      }
      case 'exit-fullscreen': exitFullscreen(); break;
    }
  };

  const expandRequested = useRef(expandOnMount);
  useEffect(() => {
    if (expandRequested.current && !controller.busy) {
      expandRequested.current = false;
      handle({ type: 'fullscreen' });
    }
  });

  const dataPanel = () => {
    switch (panel?.kind) {
      case 'topic': return <>
        <h2>Focus subject</h2>
        <form onSubmit={event => {
          event.preventDefault();
          const subject = normalizeSubject(editingTopic.subject);
          if (stalePanel || [...subject].length > 60) return;
          if (!run) setTopic({ ...editingTopic, subject });
          if (run) controller.act({ type: 'edit-topic', subject, topic: editingTopic.topic.trim() }, panel?.generation);
          closePanel();
        }}>
          <FocusSubjectPicker subjects={subjects} value={editingTopic.subject} disabled={controller.busy || stalePanel}
            onChange={subject => setEditingTopic({ ...editingTopic, subject })} />
          <label>Topic (optional) <input value={editingTopic.topic} maxLength={120}
            onChange={event => setEditingTopic({ ...editingTopic, topic: event.currentTarget.value })} /></label>
          {/* Keep suggestions from collapsing under the pointer between press and click. */}
          <button type="submit" className="primary-button" disabled={controller.busy || stalePanel}
            onMouseDown={event => event.preventDefault()}>Apply</button>
        </form>
      </>;
      case 'presets': return <>
        <h2>Presets</h2>
        {presets && manage && <PresetManager presets={presets} config={config} subject={run?.topic.subject ?? topic.subject}
          busy={controller.busy} onBuiltin={mode === 'pomodoro' ? chooseBuiltin : undefined} onSelect={choosePreset} onCommand={manage} />}
        {mode === 'pomodoro' ? !(presets && manage) && Object.entries(POMODORO_PRESETS).map(([key, preset]) =>
          <button type="button" className="text-button" key={key} onClick={() => { setTopic({ subject: '', topic: '' }); setTiming(preset); closePanel(); }}>
            {presetLabels[key as keyof typeof presetLabels]} · {preset.focusMinutes} min focus
          </button>)
          : [15, 25, 45, 60].map(value => <button type="button" className="text-button" key={value}
            onClick={() => { setTopic({ subject: '', topic: '' }); setDuration(String(value)); closePanel(); }}>{value} minutes</button>)}
      </>;
      case 'transitions':
      case 'settings':
      case 'all-settings': return <>
        <h2>{panel.kind === 'settings' ? 'Quick settings' : panel.kind === 'all-settings' ? 'Focus settings' : 'Pomodoro transitions'}</h2>
        {(liveMode === 'pomodoro' || panel.kind === 'all-settings') && <fieldset className="focus-transition-options">
          <legend>How should your Pomodoro rounds work?</legend>
          {choices.map(({ key, label, summary }) =>
            <button type="button" className="text-button" key={key} disabled={controller.busy || stalePanel}
              aria-pressed={(pomodoro?.transition ?? settings?.transitions) === key}
              onClick={() => {
                selectTransition(key);
                if (panel.kind === 'transitions') closePanel();
              }}>
              <strong>{label}</strong> {summary}
            </button>)}
        </fieldset>}
        {panel.kind !== 'transitions' && <>
        {settings && onSettings && <>
          {liveMode !== 'stopwatch' && <label><input type="checkbox" checked={settings.sound}
            disabled={controller.busy} onChange={event => onSettings({ ...settings, sound: event.currentTarget.checked })} />
            Completion sound</label>}
          {soundBlocked && settings.sound && <p role="status">Sound unavailable. Watch the timer for completion.</p>}
          <label>Start from Dashboard
            <select disabled={controller.busy} value={settings.destination}
              onChange={event => onSettings({ ...settings, destination: event.currentTarget.value as FocusSettings['destination'] })}>
              <option value="focus">Focus page</option>
              <option value="mini">Dashboard with mini timer</option>
              <option value="fullscreen">Fullscreen Focus</option>
            </select>
          </label>
        </>}
        {newTimer && liveMode === 'pomodoro' ? <FocusTimingForm
          timing={run?.config.mode === 'pomodoro' ? run.nextRoundTiming ?? settings?.timing ?? run.config.timing : timing}
          busy={controller.busy || stalePanel} nextRound={run ? nextFocusRound(run) : undefined}
          onApplyNextRound={next => {
            controller.act({ type: 'apply-next-round', timing: next });
            closePanel();
          }}
          onApply={next => {
            if (run && settings && onSettings) onSettings({ ...settings, timing: next });
            else setTiming(next);
            closePanel();
          }} /> : <p>Timer and review stay in this browser. No notifications are needed.</p>}
        </>}
        {panel.kind === 'settings' && onSettings && <button type="button" ref={moreSettings} className="text-button"
          onClick={() => setPanel({ kind: 'all-settings', generation: controller.generation })}>More settings</button>}
      </>;
      case 'review': return review || <>
        <h2>Review timer</h2>
        {!pending ? <p>There is no pending timer review.</p> : <>
          {pending.checkElapsed && <p>Check elapsed time after returning to the timer.</p>}
          {pending.rounds.length === 0 ? <p>No Focus time elapsed.</p> : <ol>
            {pending.rounds.map(round => {
              const elapsedSeconds = Math.floor(round.activeMs / 1000);
              return <li key={round.round}>
                {round.subject || 'Focus'}{round.topic ? ` · ${round.topic}` : ''} · {Math.floor(elapsedSeconds / 60)} min {elapsedSeconds % 60} sec · {round.studyDate}
                {round.unfinished ? ' · Unfinished round' : ''}
              </li>;
            })}
          </ol>}
          <p>This review did not add any study sessions.</p>
        </>}
      </>;
      case 'discard': return <>
        <h2>Discard Focus timer?</h2>
        <p>{run ? 'This clears the active timer. Pending reviews stay saved.' : 'This removes the finished timer review.'} Your study records will not change.</p>
        <button type="button" className="danger-button primary-button" disabled={controller.busy || stalePanel || (!pending && !run)}
          onClick={() => { controller.discard(panel?.generation); closePanel(); }}>Confirm discard</button>
      </>;
    }
  };

  return <>
    <div ref={workspaceRef} className="timer-surface">
      {retry}
      <FocusWorkspace temporary={temporary} mode={liveMode} state={state} clock={{ seconds, totalSeconds }}
        subject={run?.topic.subject ?? topic.subject} topic={run?.topic.topic ?? topic.topic} pomodoro={pomodoro}
        countdownSetup={liveMode === 'countdown' ? { minutes: duration } : undefined} pendingCount={count ?? (pending ? 1 : 0)}
        fullscreen={expanded} disabled={controller.busy}
        announcement={pending ? 'Timer finished. No study record was saved.' : controller.message}
        recoveryNotice={projection?.checkElapsed ? 'Check elapsed time in review.' : undefined} onAction={handle} />
    </div>
    <section className="focus-candidate-details" aria-label="Focus options">
      {!run && !pending && newTimer && config && <FocusEstimate config={config} nowMs={estimateTime} timeFormat={timeFormat} />}
      {!run && !pending && presets?.pins.map(id => {
        const preset = presets.items.find(item => item.id === id);
        const builtin = BUILTIN_ROUTINES.find(item => item.id === id);
        if (!preset && builtin) return <button className="text-button" type="button" key={id} disabled={controller.busy}
          onClick={() => chooseBuiltin(builtin.timing)}>{builtin.name}</button>;
        return preset && <button className="text-button" type="button" key={id} disabled={controller.busy}
          onClick={() => choosePreset(preset)}>{preset.name}</button>;
      })}
      {fullscreenNotice && <p role="status">{fullscreenNotice}</p>}
      {temporary ? <p>Temporary timer. No records will be saved.</p> : newTimer ? <p>Only confirmed reviews count towards study time.</p>
        : <p>Timer and review stay in this browser. Focus does not add study records.</p>}
      {pending && newTimer && <button type="button" className="text-button" disabled={controller.busy}
        onClick={() => { closePanel(); newTimer(); }}>New timer</button>}
      {controller.message && <p>{controller.message}</p>}
      {controller.manualCompletion && <button type="button" className="text-button" disabled={controller.busy}
        onClick={controller.confirmCompletion}>Check timer</button>}
      {(run || pending) && <button ref={button} type="button" className="text-button" disabled={controller.busy}
        onClick={() => openPanel('discard')}>Discard timer</button>}
      <ReviewDraftScope reviewIds={reviewIds} reviewDrafts={reviewDrafts}>
        {panel && <section ref={panelRef} className="focus-candidate-panel" tabIndex={-1}
          onKeyDown={event => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing && !event.defaultPrevented) {
              event.preventDefault();
              event.stopPropagation();
              closePanel();
            }
          }}>
          {stalePanel && <p role="status">The timer changed. Close this panel and check the current timer.</p>}
          {dataPanel()}
          <button type="button" className="text-button" onClick={closePanel}>{panel.kind === 'all-settings' ? 'Back to quick settings' : 'Close panel'}</button>
        </section>}
      </ReviewDraftScope>
    </section>
  </>;
}
