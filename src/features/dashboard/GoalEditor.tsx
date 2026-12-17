import { useEffect, useRef, useState } from 'react';
import { parseGoal } from '../../domain/goal';
import { formatDuration, percentText } from '../../domain/week';
import { Modal } from '../../ui/Modal';

type Props = {
  goalMinutes: number;
  // Minutes studied in the current window, for the live projection.
  studied: number;
  // Persists and reports honestly; the caller closes the editor only when this returns true.
  onSave: (goalMinutes: number) => boolean;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  paused?: boolean;
};

const split = (goal: number) => ({ hours: goal >= 60 ? String(Math.floor(goal / 60)) : '', minutes: goal % 60 ? String(goal % 60) : '' });

export function GoalEditor({ goalMinutes, studied, onSave, onCancel, onDirtyChange, paused }: Props) {
  const [initial] = useState(() => split(goalMinutes));
  const [{ hours, minutes }, setFields] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);
  const hoursRef = useRef<HTMLInputElement>(null);
  const minutesRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<typeof initial>) => { setFields((f) => ({ ...f, ...patch })); setFailed(false); };

  useEffect(() => { hoursRef.current?.focus(); }, []);
  const dirty = hours !== initial.hours || minutes !== initial.minutes;
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const result = parseGoal(hours, minutes);
  const message = submitted && !result.ok ? result.message : undefined;
  const minutesField = message?.startsWith('Enter a whole number of minutes') ?? false;
  const describe = (own: boolean, id: string) => ({
    'aria-invalid': message && own ? true : undefined,
    'aria-describedby': message && own ? `${id}-error` : undefined,
  });

  // Decimal hours settle into hours and minutes once the minutes field cannot conflict (5.2).
  const settle = () => {
    if (!hours.includes('.') || !['', '0'].includes(minutes.trim())) return;
    const parsed = parseGoal(hours, minutes);
    if (parsed.ok) setFields(split(parsed.goalMinutes));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!result.ok) {
      (result.message.startsWith('Enter a whole number of minutes') ? minutesRef : hoursRef).current?.focus();
      return;
    }
    if (!onSave(result.goalMinutes)) setFailed(true);
  };

  let projection: string | null = null;
  if (result.ok) {
    const goal = result.goalMinutes;
    const tail = studied > goal ? `${formatDuration(studied - goal)} over` : studied === goal ? 'goal reached' : `${formatDuration(goal - studied)} left`;
    projection = `After saving · ${percentText(studied, goal)} · ${formatDuration(studied)} studied · ${tail}`;
  }

  return (
    <Modal labelledBy="goal-title" className="confirm goal" onEscape={onCancel} paused={paused}>
      <form noValidate onSubmit={submit}>
        <div className="sheet-head">
          <h2 id="goal-title">Edit weekly goal</h2>
          <button type="button" className="text-button" onClick={onCancel}>Cancel</button>
        </div>
        <p>Today and the previous 6 days</p>
        {failed && (
          <p role="alert" className="form-error">
            Your goal could not be saved. Your entry is still here, so you can try again.
          </p>
        )}
        <div className="goal-fields">
          <div className="field">
            <label htmlFor="goal-hours">Hours</label>
            <input
              id="goal-hours" ref={hoursRef} value={hours} inputMode="decimal" autoComplete="off"
              onChange={(e) => set({ hours: e.target.value })} onBlur={settle} {...describe(!minutesField, 'goal-hours')}
            />
          </div>
          <div className="field">
            <label htmlFor="goal-minutes">Minutes</label>
            <input
              id="goal-minutes" ref={minutesRef} value={minutes} inputMode="numeric" autoComplete="off"
              onChange={(e) => set({ minutes: e.target.value })} {...describe(minutesField, 'goal-minutes')}
            />
          </div>
        </div>
        {message && <p id={minutesField ? 'goal-minutes-error' : 'goal-hours-error'} className="field-error">{message}</p>}
        {projection && <p className="projection">{projection}</p>}
        <button type="submit" className="primary-button">Save goal</button>
      </form>
    </Modal>
  );
}
