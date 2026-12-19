import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type Draft, type Entry, type Field, FIELDS, subjectSuggestions, validateDraft } from '../../domain/entry';
import type { Session } from '../../domain/session';
import { formatDuration, percentText, projectWeek, weekMinutes } from '../../domain/week';
import { Field_ } from '../../ui/Field';
import { Modal } from '../../ui/Modal';

const PRESETS = [15, 30, 45, 60];
const RATINGS = ['1', '2', '3', '4', '5'];

type Props = {
  sessions: readonly Session[];
  goalMinutes: number;
  today: string;
  refreshToday: () => string;
  // The caller owns close/confirmation and must only do so after a confirmed save.
  // Async callers must settle within a bounded deadline. Reject an uncertain result
  // and fence retries in the caller; dismissal is not a storage abort.
  onSave: (entry: Entry) => boolean | Promise<boolean>;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  paused: boolean;
  observedPeerChange?: boolean;
  initialSubject?: string;
  // Set when editing: prefills the form and excludes this record from daily and weekly totals.
  editing?: Session;
};

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export function SessionForm({ sessions, goalMinutes, today, refreshToday, onSave, onCancel, onDirtyChange, paused, editing, initialSubject = '', observedPeerChange = false }: Props) {
  const [initial] = useState<Draft>(() => editing
    ? { subject: editing.subject, topic: editing.topic ?? '', minutes: String(editing.minutes), date: editing.studyDate, confidence: String(editing.confidence) }
    : { subject: initialSubject, topic: '', minutes: '', date: today, confidence: '' });
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);
  const [failure, setFailure] = useState<'refused' | 'unconfirmed' | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(false);
  const refs = useRef<Partial<Record<Field, HTMLElement | null>>>({});
  const set = (patch: Partial<Draft>) => {
    if (inFlight.current) return;
    setDraft((d) => ({ ...d, ...patch }));
    setFailure(null);
  };

  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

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

  const cancel = () => {
    if (!inFlight.current && !paused) onCancel();
  };

  const settle = (reason: typeof failure) => {
    inFlight.current = false;
    if (!mounted.current) return;
    setSaving(false);
    setFailure(reason);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (inFlight.current || paused) return;
    // Set before flushSync and before the callback so same-turn submissions cannot
    // race the render, including a callback that synchronously submits again.
    inFlight.current = true;
    try {
      // Recheck at submission: the day may have rolled over since the form opened (5.3).
      const current = flushSync(() => {
        setSubmitted(true);
        return refreshToday();
      });
      if (!mounted.current) {
        inFlight.current = false;
        return;
      }
      const fresh = validateDraft(draft, sessions, current, editing?.id);
      if (!fresh.ok) {
        settle(null);
        const first = FIELDS.find((f) => fresh.errors[f])!;
        refs.current[first]?.focus();
        return;
      }

      setAttemptedSave(true);
      setFailure(null);
      const result = onSave(fresh.value);
      if (typeof result === 'boolean') {
        settle(result ? null : 'refused');
        return;
      }
      if (mounted.current) setSaving(true);
      void Promise.resolve(result).then(
        (saved) => settle(saved === true ? null : 'refused'),
        () => settle('unconfirmed'),
      );
    } catch {
      settle('unconfirmed');
    }
  };

  return (
    <Modal labelledBy="entry-title" className="sheet" onEscape={cancel} paused={paused}>
      <form noValidate onSubmit={submit} aria-busy={saving || undefined}>
        <div className="sheet-head">
          <h2 id="entry-title">{editing ? 'Edit session' : 'Add session'}</h2>
          <button type="button" className="text-button" aria-disabled={saving || undefined} onClick={cancel}>Cancel</button>
        </div>
        <div className="session-conflict-status" aria-live="polite" aria-atomic="true">
          {observedPeerChange && !attemptedSave && !paused && (
            <p className="notice">Saved data changed in another tab. You can keep working here. Copy anything you want to keep before reloading to save.</p>
          )}
        </div>
        <p className="week-line">
          This week · {formatDuration(week)} of {formatDuration(goalMinutes)} · {percentText(week, goalMinutes)}
        </p>
        {failure && (
          <p role="alert" className="form-error">
            {failure === 'refused'
              ? 'Your session could not be saved. Your entry is still here, so you can try again.'
              : 'Tally could not confirm the save. Your entry is still here. Check whether it saved before trying again.'}
          </p>
        )}

        <Field_ id="entry-subject" label="Subject" error={errors.subject}>
          <input
            id="entry-subject" ref={(el) => { refs.current.subject = el; }} value={draft.subject} list="entry-subjects"
            autoComplete="off" readOnly={saving} onChange={(e) => set({ subject: e.target.value })} {...describe('subject', 'entry-subject')}
          />
          <datalist id="entry-subjects">
            {subjectSuggestions(sessions, today).map((name) => <option key={name} value={name} />)}
          </datalist>
        </Field_>

        <Field_ id="entry-topic" label="Topic (optional)" error={errors.topic}>
          <input
            id="entry-topic" ref={(el) => { refs.current.topic = el; }} value={draft.topic}
            autoComplete="off" readOnly={saving} onChange={(e) => set({ topic: e.target.value })} {...describe('topic', 'entry-topic')}
          />
        </Field_>

        <Field_ id="entry-minutes" label="Minutes studied" error={errors.minutes}>
          <input
            id="entry-minutes" ref={(el) => { refs.current.minutes = el; }} value={draft.minutes} inputMode="numeric"
            autoComplete="off" readOnly={saving} onChange={(e) => set({ minutes: e.target.value })} {...describe('minutes', 'entry-minutes')}
          />
          <div className="presets" role="group" aria-label="Quick durations">
            {PRESETS.map((n) => (
              <button
                key={n} type="button" className="preset" disabled={saving} aria-label={`${n} minutes`}
                aria-pressed={draft.minutes === String(n)} onClick={() => set({ minutes: String(n) })}
              >
                {n}
              </button>
            ))}
          </div>
        </Field_>

        <Field_ id="entry-date" label="Study date" error={errors.date}>
          <input
            id="entry-date" ref={(el) => { refs.current.date = el; }} type="date" readOnly={saving} min="2000-01-01" max={today}
            onClick={(event) => {
              // The native indicator may already have consumed the activation.
              if (!inFlight.current && navigator.userActivation?.isActive) event.currentTarget.showPicker?.();
            }}
            value={draft.date === 'invalid' ? '' : draft.date}
            onChange={(e) => set({ date: e.target.value || (e.target.validity.badInput ? 'invalid' : '') })}
            {...describe('date', 'entry-date')}
          />
        </Field_>

        <fieldset className="field" aria-describedby={errors.confidence ? 'entry-confidence-scale entry-confidence-error' : 'entry-confidence-scale'}>
          <legend>Confidence</legend>
          <span className="sr-only" id="entry-confidence-scale">1 is low confidence; 5 is high confidence.</span>
          <div className="ratings">
            {RATINGS.map((n, i) => (
              <label key={n} className="rating">
                <input
                  type="radio" name="confidence" value={n} checked={draft.confidence === n} disabled={saving}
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
        <button type="submit" className="primary-button" aria-disabled={saving || undefined}>
          {editing ? 'Save changes' : 'Save session'}
        </button>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {saving && <p className="week-line">Saving session…</p>}
      </div>
    </Modal>
  );
}
