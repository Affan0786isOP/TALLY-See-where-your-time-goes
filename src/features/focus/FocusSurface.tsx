import { useEffect, useRef, useState } from 'react';
import { DEFAULT_COUNTDOWN_MINUTES, POMODORO_PRESETS, type PomodoroTiming, type PomodoroTransitions } from '../../domain/focusTimer';
import { FocusWorkspace, type FocusMode, type FocusWorkspaceAction, type FocusWorkspaceProps } from './FocusWorkspace';
import type { useFocusCandidate } from './useFocusCandidate';
import { FocusTimingForm } from './FocusTimingForm';

type Panel = 'topic' | 'presets' | 'settings' | 'transitions' | 'review' | 'discard';
const presetLabels = { classic: 'Classic', deepWork: 'Deep work', quickRevision: 'Quick revision' };

type Controller = Omit<ReturnType<typeof useFocusCandidate>, 'status' | 'refresh'>;
export function FocusSurface({ controller, review, count, newTimer }: {
  controller: Controller; review?: React.ReactNode; count?: number; newTimer?: () => void;
}) {
  const [mode, setMode] = useState<FocusMode>('countdown');
  const [duration, setDuration] = useState(String(DEFAULT_COUNTDOWN_MINUTES));
  const [transitions, setTransitions] = useState<PomodoroTransitions | null>(null);
  const [timing, setTiming] = useState<PomodoroTiming>(POMODORO_PRESETS.classic);
  const [topic, setTopic] = useState({ subject: '', topic: '' });
  const [panel, setPanel] = useState<{ kind: Panel; generation: number | undefined }>();
  const openPanel = (kind: Panel) => setPanel({ kind, generation: controller.generation });
  const stalePanel = panel !== undefined && panel.generation !== controller.generation && !(newTimer && panel.kind === 'review');
  const [expanded, setExpanded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => { if (panel) panelRef.current?.focus(); }, [panel]);
  useEffect(() => {
    if (document.activeElement === document.body) {
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
  }, []);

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
    setPanel(undefined);
    requestAnimationFrame(() => button.current?.focus());
  };
  const selectTransition = (transition: PomodoroTransitions) => {
    if (run) controller.act({ type: 'set-transitions', transitions: transition });
    else setTransitions(transition);
  };

  const handle = (action: FocusWorkspaceAction) => {
    if (controller.busy) return;
    switch (action.type) {
      case 'start':
        if (mode === 'countdown' && validMinutes) controller.start({ mode, minutes }, topic);
        else if (mode === 'stopwatch') controller.start({ mode }, topic);
        else if (mode === 'pomodoro' && transitions !== null) controller.start({ mode, timing, transitions }, topic);
        break;
      case 'pause': case 'resume': case 'finish': case 'skip-break': controller.act({ type: action.type }); break;
      case 'start-break': case 'start-focus': controller.act({ type: 'start-phase' }); break;
      case 'mode': if (!pending) setMode(action.mode); break;
      case 'duration': setDuration(action.value.slice(0, 16)); break;
      case 'transition': selectTransition(action.transition); break;
      case 'quick-settings': openPanel('settings'); break;
      case 'transitions': openPanel('transitions'); break;
      case 'edit-subject':
        if (run) setTopic(run.topic);
        openPanel('topic');
        break;
      case 'presets': if (!pending) openPanel('presets'); break;
      case 'review': case 'pending-reviews': openPanel('review'); break;
      case 'fullscreen': setExpanded(true); break;
      case 'exit-fullscreen': setExpanded(false); break;
    }
  };

  const dataPanel = () => {
    switch (panel?.kind) {
      case 'topic': return <>
        <h2>Focus subject</h2>
        <form onSubmit={event => {
          event.preventDefault();
          if (stalePanel) return;
          if (run) controller.act({ type: 'edit-topic', subject: topic.subject.trim(), topic: topic.topic.trim() }, panel?.generation);
          closePanel();
        }}>
          <label>Subject (optional) <input value={topic.subject} maxLength={80}
            onChange={event => setTopic({ ...topic, subject: event.currentTarget.value })} /></label>
          <label>Topic (optional) <input value={topic.topic} maxLength={120}
            onChange={event => setTopic({ ...topic, topic: event.currentTarget.value })} /></label>
          <button type="submit" className="primary-button" disabled={controller.busy || stalePanel}>Apply</button>
        </form>
      </>;
      case 'presets': return <>
        <h2>Presets</h2>
        {mode === 'pomodoro' ? Object.entries(POMODORO_PRESETS).map(([key, preset]) =>
          <button type="button" className="text-button" key={key} onClick={() => { setTiming(preset); closePanel(); }}>
            {presetLabels[key as keyof typeof presetLabels]} · {preset.focusMinutes} min focus
          </button>)
          : [15, 25, 45, 60].map(value => <button type="button" className="text-button" key={value}
            onClick={() => { setDuration(String(value)); closePanel(); }}>{value} minutes</button>)}
      </>;
      case 'transitions': return <>
        <h2>Pomodoro transitions</h2>
        {(['manual', 'auto-breaks', 'fully-automatic'] as const).map((choice, index) =>
          <button type="button" className="text-button" key={choice} disabled={controller.busy || stalePanel}
            onClick={() => { selectTransition(choice); closePanel(); }}>
            {['Manual', 'Auto breaks', 'Fully automatic'][index]}
          </button>)}
      </>;
      case 'settings': return <>
        <h2>Quick settings</h2>
        {newTimer && liveMode === 'pomodoro' ? <FocusTimingForm timing={run?.config.mode === 'pomodoro' ? run.config.timing : timing}
          busy={controller.busy || stalePanel} minRounds={run?.phase.round} onApply={next => {
            if (run) controller.act({ type: 'apply-next-round', timing: next });
            else setTiming(next);
            closePanel();
          }} /> : <p>Timer and review stay in this browser. Notifications and sound are off.</p>}
      </>;
      case 'review': return review ?? <>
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
        <p>This clears this timer or pending review. Your study records will not change.</p>
        <button type="button" className="danger-button primary-button" disabled={controller.busy || stalePanel || (!pending && !run)}
          onClick={() => { controller.discard(panel?.generation); closePanel(); }}>Confirm discard</button>
      </>;
    }
  };

  return <>
    <FocusWorkspace mode={liveMode} state={state} clock={{ seconds, totalSeconds }}
      subject={run?.topic.subject ?? topic.subject} topic={run?.topic.topic ?? topic.topic} pomodoro={pomodoro}
      countdownSetup={liveMode === 'countdown' ? { minutes: duration } : undefined} pendingCount={count ?? (pending ? 1 : 0)}
      fullscreen={expanded} disabled={controller.busy}
      announcement={pending ? 'Timer finished. No study record was saved.' : controller.message}
      recoveryNotice={projection?.checkElapsed ? 'Check elapsed time in review.' : undefined} onAction={handle} />
    <section className="focus-candidate-details" aria-label="Focus options">
      {newTimer ? <p>Only confirmed reviews count towards study time.</p>
        : <p>Timer and review stay in this browser. Focus does not add study records.</p>}
      {pending && newTimer && <button type="button" className="text-button" disabled={controller.busy}
        onClick={() => { closePanel(); newTimer(); }}>New timer</button>}
      {controller.message && <p>{controller.message}</p>}
      {controller.manualCompletion && <button type="button" className="text-button" disabled={controller.busy}
        onClick={controller.confirmCompletion}>Check timer</button>}
      {(run || pending) && <button ref={button} type="button" className="text-button" disabled={controller.busy}
        onClick={() => openPanel('discard')}>Discard timer</button>}
      {panel && <section ref={panelRef} className="focus-candidate-panel" tabIndex={-1}>
        {stalePanel && <p role="status">The timer changed. Close this panel and check the current timer.</p>}
        {dataPanel()}
        <button type="button" className="text-button" onClick={closePanel}>Close panel</button>
      </section>}
    </section>
  </>;
}
