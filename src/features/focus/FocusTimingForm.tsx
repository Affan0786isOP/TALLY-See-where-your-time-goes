import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { validPomodoroTiming, type PomodoroTiming } from '../../domain/focusTimer';
import { Field_ } from '../../ui/Field';

export interface FocusTimingFormProps {
  timing: PomodoroTiming;
  onApply: (next: PomodoroTiming) => void;
  nextRound?: number | null;
  onApplyNextRound?: (next: PomodoroTiming) => void;
  busy: boolean;
  minRounds?: number;
}

type TimingKey = keyof PomodoroTiming;
type Draft = Record<TimingKey, string>;
type Errors = Partial<Record<TimingKey, string>>;

const toDraft = (timing: PomodoroTiming): Draft => ({
  focusMinutes: String(timing.focusMinutes),
  shortBreakMinutes: String(timing.shortBreakMinutes),
  longBreakMinutes: String(timing.longBreakMinutes),
  rounds: String(timing.rounds),
});

function parseWhole(raw: string): number {
  const trimmed = raw.trim();
  return /^[0-9]+$/.test(trimmed) ? Number(trimmed) : NaN;
}

function validateTimingDraft(draft: Draft, minRounds: number): { ok: true; value: PomodoroTiming } | { ok: false; errors: Errors } {
  const effectiveMinRounds = Number.isInteger(minRounds) && minRounds >= 1 ? minRounds : 1;
  const parsed: PomodoroTiming = {
    focusMinutes: parseWhole(draft.focusMinutes),
    shortBreakMinutes: parseWhole(draft.shortBreakMinutes),
    longBreakMinutes: parseWhole(draft.longBreakMinutes),
    rounds: parseWhole(draft.rounds),
  };

  const errors: Errors = {};
  if (!Number.isInteger(parsed.focusMinutes) || parsed.focusMinutes < 1 || parsed.focusMinutes > 120) {
    errors.focusMinutes = 'Enter a whole number from 1 to 120.';
  }
  if (!Number.isInteger(parsed.shortBreakMinutes) || parsed.shortBreakMinutes < 1 || parsed.shortBreakMinutes > 60) {
    errors.shortBreakMinutes = 'Enter a whole number from 1 to 60.';
  }
  if (!Number.isInteger(parsed.longBreakMinutes) || parsed.longBreakMinutes < 1 || parsed.longBreakMinutes > 60) {
    errors.longBreakMinutes = 'Enter a whole number from 1 to 60.';
  }
  if (
    !Number.isInteger(parsed.rounds) ||
    parsed.rounds < effectiveMinRounds ||
    parsed.rounds > 12
  ) {
    errors.rounds = effectiveMinRounds > 12
      ? 'Enter a whole number up to 12.'
      : `Enter a whole number from ${effectiveMinRounds} to 12.`;
  }

  if (Object.keys(errors).length > 0 || !validPomodoroTiming(parsed) || parsed.rounds < effectiveMinRounds) {
    return { ok: false, errors };
  }

  return { ok: true, value: parsed };
}

const FIELD_ORDER: readonly { key: TimingKey; label: string }[] = [
  { key: 'focusMinutes', label: 'Focus (minutes)' },
  { key: 'shortBreakMinutes', label: 'Short break (minutes)' },
  { key: 'longBreakMinutes', label: 'Long break (minutes)' },
  { key: 'rounds', label: 'Rounds' },
];

export function FocusTimingForm({ timing, onApply, busy, minRounds = 1, nextRound, onApplyNextRound }: FocusTimingFormProps) {
  const baseId = useId();
  const [prevTiming, setPrevTiming] = useState(timing);
  const [draft, setDraft] = useState<Draft>(() => toDraft(timing));
  const [submitted, setSubmitted] = useState(false);
  const [selectedRound, setSelectedRound] = useState<number>();
  const refs = useRef<Partial<Record<TimingKey, HTMLInputElement | null>>>({});

  if (
    prevTiming.focusMinutes !== timing.focusMinutes ||
    prevTiming.shortBreakMinutes !== timing.shortBreakMinutes ||
    prevTiming.longBreakMinutes !== timing.longBreakMinutes ||
    prevTiming.rounds !== timing.rounds
  ) {
    setPrevTiming(timing);
    setDraft(toDraft(timing));
    setSubmitted(false);
    setSelectedRound(undefined);
  }

  const roundCount = parseWhole(draft.rounds);
  const reason = nextRound == null ? 'No focus round remains in this cycle.'
    : !Number.isInteger(roundCount) || roundCount < nextRound ? `Enter at least ${nextRound} rounds to include the next focus round.`
    : !onApplyNextRound ? 'Changes can only apply to the next cycle.' : undefined;
  const useNextRound = selectedRound !== undefined && selectedRound === nextRound && !reason;
  if (selectedRound !== undefined && !useNextRound) setSelectedRound(undefined);

  const validation = validateTimingDraft(draft, minRounds);
  const errors = submitted && !validation.ok ? validation.errors : {};

  const updateField = (key: TimingKey, value: string) => {
    if (busy) return;
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;

    const result = validateTimingDraft(draft, minRounds);
    if (!result.ok) {
      flushSync(() => setSubmitted(true));
      const firstInvalid = FIELD_ORDER.find(({ key }) => result.errors[key]);
      if (firstInvalid) refs.current[firstInvalid.key]?.focus();
      return;
    }

    setSubmitted(false);
    setSelectedRound(undefined);
    if (useNextRound && onApplyNextRound) onApplyNextRound(result.value);
    else onApply(result.value);
  };

  return (
    <form className="focus-timing-form" noValidate onSubmit={handleSubmit}>
      {FIELD_ORDER.map(({ key, label }) => {
        const id = `${baseId}-${key}`;
        const error = errors[key];
        return (
          <Field_ key={key} id={id} label={label} error={error}>
            <input
              ref={(node) => { refs.current[key] = node; }}
              id={id}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              disabled={busy}
              value={draft[key]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => updateField(key, event.currentTarget.value)}
            />
          </Field_>
        );
      })}
      {nextRound !== undefined && (
        <fieldset disabled={busy} style={{ minInlineSize: 0 }}>
          <legend>Apply from</legend>
          <label style={{ display: 'flex', alignItems: 'center', minBlockSize: 44 }}>
            <input type="radio" name={`${baseId}-boundary`} style={{ inlineSize: 'auto' }}
              checked={!useNextRound} onChange={() => setSelectedRound(undefined)} />
            Next cycle
          </label>
          <label style={{ display: 'flex', alignItems: 'center', minBlockSize: 44 }}>
            <input type="radio" name={`${baseId}-boundary`} style={{ inlineSize: 'auto' }}
              checked={useNextRound} disabled={!!reason} aria-describedby={reason ? `${baseId}-reason` : undefined}
              onChange={() => setSelectedRound(nextRound ?? undefined)} />
            Next round
          </label>
          {reason && <p id={`${baseId}-reason`}>{reason}</p>}
        </fieldset>
      )}
      <button type="submit" className="primary-button" disabled={busy}>
        Apply
      </button>
    </form>
  );
}
