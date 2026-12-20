import { transitions } from './transitionChoices';
import { useId, useState, type ReactNode } from 'react';
import './focus-workspace.css';

export type FocusMode = 'countdown' | 'pomodoro' | 'stopwatch';
export type FocusTransition = 'manual' | 'auto-breaks' | 'fully-automatic';
type BreakPhase = 'short-break' | 'long-break';
type Phase = 'focus' | BreakPhase;
export type FocusViewState =
  | { kind: 'idle' }
  | { kind: 'running' | 'paused'; phase: Phase }
  | { kind: 'waiting'; completedPhase: Phase; nextPhase: Phase }
  | { kind: 'finished' };

type SimpleAction = 'start' | 'pause' | 'resume' | 'finish' | 'start-break' | 'start-focus' | 'skip-break' | 'review'
  | 'edit-subject' | 'presets' | 'quick-settings' | 'transitions' | 'pending-reviews' | 'fullscreen' | 'exit-fullscreen';

export type FocusWorkspaceAction =
  | { type: 'mode'; mode: FocusMode }
  | { type: 'duration'; value: string }
  | { type: 'transition'; transition: FocusTransition }
  | { type: SimpleAction };

export type FocusWorkspaceProps = {
  mode: FocusMode;
  state: FocusViewState;
  clock: { seconds: number; totalSeconds?: number };
  subject?: string;
  topic?: string;
  pomodoro?: { round: number; rounds: number; transition: FocusTransition | null };
  countdownSetup?: { minutes: string; error?: string; estimate?: string };
  pendingCount: number;
  fullscreen?: boolean;
  temporary?: boolean;
  disabled?: boolean;
  announcement?: string;
  recoveryNotice?: string;
  onAction: (action: FocusWorkspaceAction) => void;
};

const modes = [
  { key: 'countdown', label: 'Countdown' },
  { key: 'pomodoro', label: 'Pomodoro' },
  { key: 'stopwatch', label: 'Stopwatch' },
] as const;



const phaseLabel: Record<Phase, string> = {
  focus: 'Focus', 'short-break': 'Short break', 'long-break': 'Long break',
};

function PhaseStatus({ state, pomodoro, announcement }: Pick<FocusWorkspaceProps, 'state' | 'pomodoro' | 'announcement'>) {
  const phase = state.kind === 'waiting' ? `${phaseLabel[state.nextPhase]} ready`
    : state.kind === 'running' || state.kind === 'paused' ? phaseLabel[state.phase] : null;
  const cue = pomodoro && phase ? `${phase}. Round ${pomodoro.round} of ${pomodoro.rounds}.` : '';
  // Returning to an existing timer is silent. A controller message supersedes
  // the previous cue so clearing it won't repeat an old phase.
  const [status, setStatus] = useState({ cue, announcement, text: announcement });
  if (cue !== status.cue || announcement !== status.announcement) {
    setStatus({ cue, announcement, text: announcement ?? (cue !== status.cue ? cue : '') });
  }
  return <div role="status" aria-live="polite" aria-atomic="true" className="focus-screen-reader">{status.text}</div>;
}

const clampClock = (seconds: number) => Number.isFinite(seconds) ? Math.floor(Math.max(0, seconds)) : 0;
const two = (value: number) => String(value).padStart(2, '0');

function digits(raw: number, alwaysShowHours = false) {
  const seconds = clampClock(raw);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return (hours > 0 || alwaysShowHours ? `${two(hours)}:` : '') + `${two(minutes)}:${two(seconds % 60)}`;
}

function spokenTime(raw: number) {
  const seconds = clampClock(raw);
  const parts = [
    [Math.floor(seconds / 3600), 'hour'],
    [Math.floor(seconds / 60) % 60, 'minute'],
    [seconds % 60, 'second'],
  ] as const;
  return parts.filter(([count]) => count > 0)
    .map(([count, unit]) => `${count} ${unit}${count === 1 ? '' : 's'}`)
    .join(', ') || '0 seconds';
}

function point(radius: number, ratio: number) {
  const angle = ratio * Math.PI * 2;
  return { x: 100 + radius * Math.sin(angle), y: 100 - radius * Math.cos(angle) };
}

const ticks = Array.from({ length: 60 }, (_, index) => ({
  index,
  inner: point(index % 5 === 0 ? 63 : 66, index / 60),
  outer: point(69, index / 60),
}));

function Clock({ mode, state, clock }: Pick<FocusWorkspaceProps, 'mode' | 'state' | 'clock'>) {
  const stopwatch = mode === 'stopwatch';
  const remaining = clampClock(clock.seconds);
  const total = clampClock(clock.totalSeconds ?? 0);
  const value = state.kind === 'waiting' ? 0 : remaining;
  const ratio = total > 0 ? 1 - Math.min(value, total) / total : 0;
  const percent = Math.round(ratio * 100);
  const marker = point(76, ratio);
  const accessible = stopwatch
    ? { name: 'Elapsed time', text: spokenTime(value) }
    : {
      name: 'Remaining time',
      text: total ? `${spokenTime(value)} of ${spokenTime(total)}; ${percent}% elapsed` : spokenTime(value),
    };

  const lengthClass = stopwatch && value >= 360000 ? ' focus-clock__digits--long'
    : !stopwatch && value >= 3600 ? ' focus-clock__digits--hours' : '';

  return (
    <div className={`focus-clock${stopwatch ? ' focus-clock--digital' : ''}`} role="timer" aria-live="off" aria-label={accessible.name}>
      {!stopwatch && (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 200 200" className="focus-clock__ring">
          <circle className="focus-clock__track" cx="100" cy="100" r="84" fill="none" strokeWidth="13" />
          {ticks.map(({ index, inner, outer }) => (
            <line key={index} className="focus-clock__tick" x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y}
              strokeWidth={index % 5 === 0 ? '1.3' : '0.65'} />
          ))}
          {ratio > 0 && (
            <>
              <circle className="focus-clock__elapsed" cx="100" cy="100" r="76" fill="none" strokeWidth="2"
                pathLength="100" strokeDasharray={`${ratio * 100} 100`} transform="rotate(-90 100 100)" />
              <circle className="focus-clock__endpoint" cx={marker.x} cy={marker.y} r="3" />
            </>
          )}
        </svg>
      )}
      <div className="focus-clock__readout" aria-hidden="true">
        <span className={`focus-clock__digits${lengthClass}`}>{digits(value, stopwatch)}</span>
        {stopwatch ? <span className="focus-clock__label">Elapsed time</span>
          : total > 0 && <span className="focus-clock__label">of {digits(total)}</span>}
      </div>
      <span className="focus-screen-reader">{accessible.text}</span>
    </div>
  );
}

function WorkspaceButton({ children, primary = false, disabled, onClick }: {
  children: ReactNode; primary?: boolean; disabled?: boolean; onClick: () => void;
}) {
  return <button type="button" className={primary ? 'primary-button' : 'text-button'} disabled={disabled} onClick={event => {
    // WebKit does not focus pointer-activated buttons. Capture the real
    // opener before a panel or fullscreen view takes keyboard focus.
    event.currentTarget.focus({ preventScroll: true });
    onClick();
  }}>
    {children}
  </button>;
}

export function FocusWorkspace(props: FocusWorkspaceProps) {
  const { mode, state, clock, subject, topic, pendingCount, countdownSetup, pomodoro, onAction } = props;
  const id = useId();
  const isIdle = state.kind === 'idle';
  const isLive = state.kind === 'running' || state.kind === 'paused' || state.kind === 'waiting';
  const showTransitionPrompt = isIdle && mode === 'pomodoro' && (pomodoro?.transition ?? null) === null;
  const phase = state.kind === 'running' || state.kind === 'paused'
    ? state.phase : state.kind === 'waiting' ? state.completedPhase : null;
  const control: { type: SimpleAction; text: string } = state.kind === 'idle' ? { type: 'start', text: 'Start' }
    : state.kind === 'running' ? { type: 'pause', text: 'Pause' }
      : state.kind === 'paused' ? { type: 'resume', text: 'Resume' }
        : state.kind === 'waiting' ? state.nextPhase === 'focus'
          ? { type: 'start-focus', text: 'Start focus' } : { type: 'start-break', text: 'Start break' }
          : { type: 'review', text: 'Review' };
  const canSkip = mode === 'pomodoro' && (state.kind === 'waiting'
    ? state.nextPhase !== 'focus'
    : phase !== null && phase !== 'focus');
  const minutes = countdownSetup && /^[0-9]+$/.test(countdownSetup.minutes) ? Number(countdownSetup.minutes) : NaN;
  const validMinutes = Number.isInteger(minutes) && minutes >= 1 && minutes <= 240;
  const stepBase = validMinutes ? minutes : 25;
  const localError = countdownSetup?.error ?? (countdownSetup && !validMinutes ? 'Enter a whole number from 1 to 240.' : undefined);
  const stopStart = showTransitionPrompt || (mode === 'countdown' && Boolean(countdownSetup && localError));
  const selectedTransition = transitions.find((item) => item.key === pomodoro?.transition)?.label;
  const action = (type: SimpleAction) => () => onAction({ type });

  return (
    <section className={`focus-workspace${props.fullscreen ? ' focus-workspace--fullscreen' : ''}`} aria-labelledby={`${id}-heading`}>
      <div className="focus-workspace__top">
        <h1 id={`${id}-heading`} tabIndex={-1}>Focus</h1>
        <div className="focus-workspace__top-controls">
          <WorkspaceButton disabled={props.disabled && !props.fullscreen} onClick={action(props.fullscreen ? 'exit-fullscreen' : 'fullscreen')}>
            {props.fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </WorkspaceButton>
          {!props.fullscreen && <WorkspaceButton disabled={props.disabled} onClick={action('quick-settings')}>Quick settings</WorkspaceButton>}
        </div>
      </div>
      <PhaseStatus state={state} pomodoro={pomodoro} announcement={props.announcement} />
      {(props.recoveryNotice || props.temporary) && (
        <div className="focus-workspace__feedback">
          {props.recoveryNotice && <p>{props.recoveryNotice}</p>}
          {props.temporary && <p className="focus-workspace__warning">Temporary session. Closing or refreshing this tab will lose your timer. Other tabs cannot control it.</p>}
        </div>
      )}
      {!props.fullscreen && (
        <fieldset className="focus-workspace__modes" disabled={isLive || props.disabled} aria-describedby={isLive ? `${id}-mode-lock` : undefined}>
          <legend className="focus-screen-reader">Timer mode</legend>
          <div className="focus-workspace__mode-options">
            {modes.map(({ key, label }) => (
              <label className="focus-workspace__mode" key={key}>
                <input className="focus-screen-reader" type="radio" name={`${id}-mode`} value={key} checked={mode === key}
                  onChange={() => onAction({ type: 'mode', mode: key })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {isLive && <p className="focus-workspace__mode-lock" id={`${id}-mode-lock`}>Finish or discard to change mode.</p>}
        </fieldset>
      )}
      <div className="focus-workspace__intro">
        <div className="focus-workspace__phase">
          {phase !== null && <span>{phaseLabel[phase]}</span>}
          {mode === 'pomodoro' && !isIdle && pomodoro
            && <span>Round {pomodoro.round} of {pomodoro.rounds}</span>}
          {mode === 'pomodoro' && selectedTransition && !props.fullscreen
            && <WorkspaceButton disabled={props.disabled} onClick={action('transitions')}>{selectedTransition} <span aria-hidden="true">⌄</span></WorkspaceButton>}
        </div>
        <div className="focus-workspace__subject">
          <h2>{subject || (isIdle ? 'Ready to focus' : 'Focus session')}</h2>
          {topic && <p>{topic}</p>}
        </div>
        {!props.fullscreen && state.kind !== 'finished' && (
          <WorkspaceButton disabled={props.disabled} onClick={action('edit-subject')}>{subject ? 'Edit subject' : 'Add a subject (optional)'}</WorkspaceButton>
        )}
        {mode === 'countdown' && isIdle && countdownSetup && !props.fullscreen && (
          <div className="focus-workspace__duration">
            <label htmlFor={`${id}-minutes`}>Duration (minutes)</label>
            <div className="focus-workspace__stepper">
              <button type="button" className="text-button" aria-label="Decrease duration by 5 minutes" disabled={props.disabled || (validMinutes && minutes === 1)}
                onClick={() => onAction({ type: 'duration', value: String(Math.max(1, stepBase - 5)) })}>−</button>
              <input id={`${id}-minutes`} type="text" disabled={props.disabled} inputMode="numeric" autoComplete="off" value={countdownSetup.minutes}
                aria-invalid={Boolean(localError)} aria-describedby={localError ? `${id}-duration-error` : undefined}
                onChange={(event) => onAction({ type: 'duration', value: event.currentTarget.value })} />
              <button type="button" className="text-button" aria-label="Increase duration by 5 minutes" disabled={props.disabled || (validMinutes && minutes === 240)}
                onClick={() => onAction({ type: 'duration', value: String(Math.min(240, stepBase + 5)) })}>+</button>
            </div>
            {localError ? <p className="focus-workspace__error" id={`${id}-duration-error`}>{localError}</p>
              : countdownSetup.estimate && <p>{countdownSetup.estimate}</p>}
          </div>
        )}
        {showTransitionPrompt && !props.fullscreen && (
          <fieldset className="focus-workspace__transitions" disabled={props.disabled}>
            <legend>How should your Pomodoro rounds work?</legend>
            {transitions.map(({ key, label, summary }) => (
              <label key={key}>
                <input type="radio" name={`${id}-transition`} onChange={() => onAction({ type: 'transition', transition: key })} />
                <span><strong>{label}</strong> {summary}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="focus-workspace__visual"><Clock mode={mode} state={state} clock={clock} /></div>
      <div className="focus-workspace__actions">
        <WorkspaceButton primary disabled={props.disabled || (isIdle && stopStart)}
          onClick={action(control.type)}>
          {control.text}
        </WorkspaceButton>
        {isLive && <WorkspaceButton disabled={props.disabled} onClick={action('finish')}>Finish</WorkspaceButton>}
        {canSkip && <WorkspaceButton disabled={props.disabled} onClick={action('skip-break')}>Skip break</WorkspaceButton>}
        {!props.fullscreen && mode !== 'stopwatch' && !isLive && (
          <WorkspaceButton disabled={props.disabled} onClick={action('presets')}>Presets</WorkspaceButton>
        )}
      </div>
      {!props.fullscreen && pendingCount > 0 && (
        <div className="focus-workspace__pending">
          <WorkspaceButton disabled={props.disabled} onClick={action('pending-reviews')}>Pending reviews ({pendingCount})</WorkspaceButton>
        </div>
      )}
    </section>
  );
}
