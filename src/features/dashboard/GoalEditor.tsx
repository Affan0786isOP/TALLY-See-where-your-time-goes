import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { parseGoal, type GoalField } from '../../domain/goal';
import { formatDuration, percentText } from '../../domain/week';
import { Modal } from '../../ui/Modal';

type Props = {
  goalMinutes: number;
  // Minutes studied in the current window, for the live projection.
  studied: number;
  // Persists and reports honestly; the caller closes the editor only when this returns true.
  onSave: (goalMinutes: number) => boolean | Promise<boolean>;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  paused?: boolean;
};

const split = (goal: number) => ({ hours: goal >= 60 ? String(Math.floor(goal / 60)) : '', minutes: goal % 60 ? String(goal % 60) : '' });

export function GoalEditor({ goalMinutes, studied, onSave, onCancel, onDirtyChange, paused }: Props) {
  const [initial] = useState(() => split(goalMinutes));
  const [{ hours, minutes }, setFields] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState<false | 'refused' | 'unconfirmed'>(false);
  const [saving, setSaving] = useState(false);
  const pendingSave = useRef(false);
  const mounted = useRef(false);
  const hoursRef = useRef<HTMLInputElement>(null);
  const minutesRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<typeof initial>) => {
    if (pendingSave.current) return;
    setFields((f) => ({ ...f, ...patch }));
    setFailed(false);
  };

  useEffect(() => {
    mounted.current = true;
    hoursRef.current?.focus();
    return () => { mounted.current = false; };
  }, []);
  const dirty = hours !== initial.hours || minutes !== initial.minutes;
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const result = parseGoal(hours, minutes);
  const error = submitted && !result.ok ? result : null;
  const describe = (field: GoalField) => ({
    'aria-invalid': error?.field === field ? true : undefined,
    'aria-describedby': error?.field === field ? `goal-${field}-error` : undefined,
  });

  // Decimal hours settle into hours and minutes once the minutes field cannot conflict (5.2).
  const settle = () => {
    if (pendingSave.current || !hours.includes('.') || !['', '0'].includes(minutes.trim())) return;
    const parsed = parseGoal(hours, minutes);
    if (parsed.ok) setFields(split(parsed.goalMinutes));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pendingSave.current) return;
    if (!result.ok) {
      // Attach the error description before focus moves to the input.
      flushSync(() => setSubmitted(true));
      (result.field === 'minutes' ? minutesRef : hoursRef).current?.focus();
      return;
    }
    setSubmitted(true);
    setFailed(false);
    pendingSave.current = true;
    const finish = (failure: typeof failed) => {
      pendingSave.current = false;
      if (!mounted.current) return;
      setSaving(false);
      setFailed(failure);
    };
    try {
      const outcome = onSave(result.goalMinutes);
      if (typeof outcome === 'boolean') { finish(outcome ? false : 'refused'); return; }
      setSaving(true);
      void outcome.then((saved) => finish(saved ? false : 'refused'), () => finish('unconfirmed'));
    } catch {
      finish('unconfirmed');
    }
  };
  const cancel = () => { if (!pendingSave.current) onCancel(); };

  let projection: string | null = null;
  if (result.ok) {
    const goal = result.goalMinutes;
    const tail = studied > goal ? `${formatDuration(studied - goal)} over` : studied === goal ? 'goal reached' : `${formatDuration(goal - studied)} left`;
    projection = `After saving · ${percentText(studied, goal)} · ${formatDuration(studied)} studied · ${tail}`;
  }

  return (
    <Modal labelledBy="goal-title" className="confirm goal" onEscape={cancel} paused={paused}>
      <form noValidate onSubmit={submit} aria-busy={saving || undefined}>
        <div className="sheet-head">
          <h2 id="goal-title">Edit weekly goal</h2>
          <button type="button" className="text-button" aria-disabled={saving || undefined} onClick={cancel}>Cancel</button>
        </div>
        <p>Today and the previous 6 days</p>
        {failed && (
          <p role="alert" className="form-error">
            {failed === 'unconfirmed' ? 'The goal save could not be verified. Your entry is still here.'
              : 'Your goal could not be saved. Your entry is still here, so you can try again.'}
          </p>
        )}
        <div className="goal-fields">
          <div className="field">
            <label htmlFor="goal-hours">Hours</label>
            <input
              id="goal-hours" readOnly={saving} ref={hoursRef} value={hours} inputMode="decimal" autoComplete="off"
              onChange={(e) => set({ hours: e.target.value })} onBlur={settle} {...describe('hours')}
            />
          </div>
          <div className="field">
            <label htmlFor="goal-minutes">Minutes</label>
            <input
              id="goal-minutes" readOnly={saving} ref={minutesRef} value={minutes} inputMode="numeric" enterKeyHint="done" autoComplete="off"
              onChange={(e) => set({ minutes: e.target.value })} {...describe('minutes')}
            />
          </div>
        </div>
        {error && <p className="field-error"><span id={`goal-${error.field}-error`}>{error.message}</span></p>}
        {projection && <p className="projection">{projection}</p>}
        <button type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" className="primary-button" aria-disabled={saving || undefined}>Save goal</button>
      </form>
    </Modal>
  );
}
