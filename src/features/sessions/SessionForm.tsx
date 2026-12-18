import { type ReactNode, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type Draft, type Entry, type Field, FIELDS, subjectSuggestions, validateDraft } from '../../domain/entry';
import type { Session } from '../../domain/session';
import { formatDuration, percentText, projectWeek, weekMinutes } from '../../domain/week';
import { Modal } from '../../ui/Modal';

const PRESETS = [15, 30, 45, 60];
const RATINGS = ['1', '2', '3', '4', '5'];

type Props = {
  sessions: readonly Session[];
  goalMinutes: number;
  today: string;
  refreshToday: () => string;
  // Persists and reports honestly; the form closes only when this returns true.
  onSave: (entry: Entry) => boolean;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  paused: boolean;
  // Set when editing: prefills the form and excludes this record from daily and weekly totals.
  editing?: Session;
};

function Field_({ id, label, error, children }: { id: string; label: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function SessionForm({ sessions, goalMinutes, today, refreshToday, onSave, onCancel, onDirtyChange, paused, editing }: Props) {
  const [initial] = useState<Draft>(() => editing
    ? { subject: editing.subject, topic: editing.topic ?? '', minutes: String(editing.minutes), date: editing.studyDate, confidence: String(editing.confidence) }
    : { subject: '', topic: '', minutes: '', date: today, confidence: '' });
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);
  const refs = useRef<Partial<Record<Field, HTMLElement | null>>>({});
  const set = (patch: Partial<Draft>) => { setDraft((d) => ({ ...d, ...patch })); setFailed(false); };

  useEffect(() => { refs.current.subject?.focus(); }, []);
  const dirty = FIELDS.some((f) => draft[f] !== initial[f]);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const result = validateDraft(draft, sessions, today, editing?.id);
  const errors = submitted && !result.ok ? result.errors : {};
  const week = weekMinutes(sessions, today);
  const projection = result.ok ? projectWeek(sessions, goalMinutes, today, { date: result.value.studyDate, minutes: result.value.minutes }, editing?.id) : null;

  const describe = (field: Field, id: string) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-error` : undefined,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    // Recheck at submission: the day may have rolled over since the form opened (5.3).
    const current = flushSync(() => {
      setSubmitted(true);
      return refreshToday();
    });
    const fresh = validateDraft(draft, sessions, current, editing?.id);
    if (!fresh.ok) {
      const first = FIELDS.find((f) => fresh.errors[f])!;
      (refs.current[first] as HTMLElement | null)?.focus();
      return;
    }
    if (!onSave(fresh.value)) setFailed(true);
  };

  return (
    <Modal labelledBy="entry-title" className="sheet" onEscape={onCancel} paused={paused}>
      <form noValidate onSubmit={submit}>
        <div className="sheet-head">
          <h2 id="entry-title">{editing ? 'Edit session' : 'Add session'}</h2>
          <button type="button" className="text-button" onClick={onCancel}>Cancel</button>
        </div>
        <p className="week-line">
          This week · {formatDuration(week)} of {formatDuration(goalMinutes)} · {percentText(week, goalMinutes)}
        </p>
        {failed && (
          <p role="alert" className="form-error">
            Your session could not be saved. Your entry is still here, so you can try again.
          </p>
        )}

        <Field_ id="entry-subject" label="Subject" error={errors.subject}>
          <input
            id="entry-subject" ref={(el) => { refs.current.subject = el; }} value={draft.subject} list="entry-subjects"
            autoComplete="off" onChange={(e) => set({ subject: e.target.value })} {...describe('subject', 'entry-subject')}
          />
          <datalist id="entry-subjects">
            {subjectSuggestions(sessions, today).map((name) => <option key={name} value={name} />)}
          </datalist>
        </Field_>

        <Field_ id="entry-topic" label="Topic (optional)" error={errors.topic}>
          <input
            id="entry-topic" ref={(el) => { refs.current.topic = el; }} value={draft.topic}
            autoComplete="off" onChange={(e) => set({ topic: e.target.value })} {...describe('topic', 'entry-topic')}
          />
        </Field_>

        <Field_ id="entry-minutes" label="Minutes studied" error={errors.minutes}>
          <input
            id="entry-minutes" ref={(el) => { refs.current.minutes = el; }} value={draft.minutes} inputMode="numeric"
            autoComplete="off" onChange={(e) => set({ minutes: e.target.value })} {...describe('minutes', 'entry-minutes')}
          />
          <div className="presets" role="group" aria-label="Quick durations">
            {PRESETS.map((n) => (
              <button
                key={n} type="button" className="preset" aria-label={`${n} minutes`}
                aria-pressed={draft.minutes === String(n)} onClick={() => set({ minutes: String(n) })}
              >
                {n}
              </button>
            ))}
          </div>
        </Field_>

        <Field_ id="entry-date" label="Study date" error={errors.date}>
          <input
            id="entry-date" ref={(el) => { refs.current.date = el; }} type="date" min="2000-01-01" max={today}
            onClick={(event) => {
              // The native indicator may already have consumed the activation.
              if (navigator.userActivation?.isActive) event.currentTarget.showPicker?.();
            }}
            value={draft.date === 'invalid' ? '' : draft.date}
            onChange={(e) => set({ date: e.target.value || (e.target.validity.badInput ? 'invalid' : '') })}
            {...describe('date', 'entry-date')}
          />
        </Field_>

        <fieldset className="field" aria-describedby={errors.confidence ? 'entry-confidence-error' : undefined}>
          <legend>Confidence</legend>
          <div className="ratings">
            {RATINGS.map((n, i) => (
              <label key={n} className="rating">
                <input
                  type="radio" name="confidence" value={n} checked={draft.confidence === n}
                  ref={i === 0 ? (el) => { refs.current.confidence = el; } : undefined}
                  onChange={() => set({ confidence: n })}
                />
                <span>{n}{draft.confidence === n && <Check />}</span>
              </label>
            ))}
          </div>
          <div className="scale-ends" aria-hidden="true"><span>Low</span><span>High</span></div>
          {errors.confidence && <p id="entry-confidence-error" className="field-error">{errors.confidence}</p>}
        </fieldset>

        {projection && <p className="projection">After saving · {formatDuration(projection.minutes)} · {projection.percent}</p>}
        <button type="submit" className="primary-button">{editing ? 'Save changes' : 'Save session'}</button>
      </form>
    </Modal>
  );
}
