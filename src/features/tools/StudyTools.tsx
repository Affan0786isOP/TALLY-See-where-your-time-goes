import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { formatDateLong } from '../../domain/calendar';
import { type Exam, type ExamDraft, countdownLabel, daysUntil, sortExams, validateExam } from '../../domain/exam';
import { Field_ } from '../../ui/Field';
import { Modal } from '../../ui/Modal';

type Props = {
  exams: readonly Exam[];
  // False when saved exams or their storage source cannot be read.
  readable: boolean;
  today: string;
  // Persists and reports honestly; a form or confirmation closes only when this returns true.
  onSave: (exams: Exam[]) => boolean;
  onGuardedAdd?: (exam: Exam) => Promise<boolean>;
  onGuardedChange?: (intent: ExamChange) => Promise<boolean>;
  // Stacked dialog on top (the discard confirmation): the exam dialogs neither trap nor react.
  paused: boolean;
  // Tells the shell which exam dialog is open so it can lock the page behind it and guard navigation (2.5).
  onEditor: (mode: ExamMode | null) => void;
  onDirtyChange: (dirty: boolean) => void;
  // Asks the shell to confirm before running `proceed` (a dirty form being left).
  onHold: (proceed: () => void) => void;
};

export type ExamMode = 'add' | 'edit' | 'delete';
export type ExamChange = { kind: 'edit'; previous: Readonly<Exam>; next: Readonly<Exam> }
  | { kind: 'delete'; previous: Readonly<Exam> };
type Editing = { exam?: Exam } | null;

const startDraft = (exam?: Exam): ExamDraft => ({ name: exam?.name ?? '', subject: exam?.subject ?? '', examDate: exam?.examDate ?? '' });

function ExamForm({ exam, exams, today, onSave, onGuardedAdd, onGuardedChange, onClose, onHold, onDirtyChange, paused }: {
  exam?: Exam; exams: readonly Exam[]; today: string; onSave: (exams: Exam[]) => boolean;
  onGuardedAdd?: (exam: Exam) => Promise<boolean>; onGuardedChange?: (intent: ExamChange) => Promise<boolean>;
  onClose: () => void;
  onHold: (proceed: () => void) => void; onDirtyChange: (dirty: boolean) => void; paused: boolean;
}) {
  const [draft, setDraft] = useState<ExamDraft>(() => startDraft(exam));
  const [errors, setErrors] = useState<Partial<Record<keyof ExamDraft, string>>>({});
  const [failed, setFailed] = useState<boolean | 'unconfirmed'>(false);
  const [saving, setSaving] = useState(false);
  const [useGuarded] = useState(() => exam ? onGuardedChange !== undefined : onGuardedAdd !== undefined);
  const pending = useRef(false);
  const mounted = useRef(false);
  const refs = useRef<Partial<Record<keyof ExamDraft, HTMLInputElement | null>>>({});
  const set = (patch: Partial<ExamDraft>) => {
    if (!pending.current) { setDraft((d) => ({ ...d, ...patch })); setFailed(false); }
  };
  useEffect(() => {
    mounted.current = true;
    refs.current.name?.focus();
    return () => { mounted.current = false; };
  }, []);

  // A restored draft is pristine again, so leaving never asks needlessly (UX-18b).
  const initial = startDraft(exam);
  const dirty = (['name', 'subject', 'examDate'] as const).some((f) => draft[f] !== initial[f]);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const cancel = () => { if (!pending.current) { if (dirty) onHold(onClose); else onClose(); } };

  const describe = (field: keyof ExamDraft, id: string) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-error` : undefined,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending.current) return;
    const result = validateExam(draft, today, exam);
    if (!result.ok) {
      // Attach the accessible error before focus moves to the invalid field.
      flushSync(() => setErrors(result.errors));
      refs.current[(['name', 'subject', 'examDate'] as const).find((f) => result.errors[f])!]?.focus();
      return;
    }
    setErrors({});
    // New ids need a secure context; fail honestly and keep the draft rather than throw.
    if (!exam && (!window.isSecureContext || typeof crypto.randomUUID !== 'function')) { setFailed(true); return; }
    const proposed = { id: exam?.id ?? crypto.randomUUID(), ...result.value };
    if (!useGuarded) {
      const next = exam ? exams.map(row => row.id === exam.id ? proposed : row) : [...exams, proposed];
      if (!onSave(next)) setFailed(true);
      return;
    }
    if (exam ? !onGuardedChange : !onGuardedAdd) { setFailed('unconfirmed'); return; }
    pending.current = true;
    setSaving(true);
    setFailed(false);
    const finish = (failure: typeof failed) => {
      pending.current = false;
      if (mounted.current) { setSaving(false); setFailed(failure); }
    };
    const resultPromise = exam
      ? onGuardedChange!({ kind: 'edit', previous: exam, next: proposed })
      : onGuardedAdd!(proposed);
    void resultPromise.then(saved => finish(!saved), () => finish('unconfirmed'));
  };

  return (
    <Modal labelledBy="exam-title" className="sheet" onEscape={cancel} paused={paused}>
      <form noValidate onSubmit={submit} aria-busy={saving || undefined}>
        <div className="sheet-head">
          <h2 id="exam-title">{exam ? 'Edit exam' : 'Add exam'}</h2>
          <button type="button" className="text-button" aria-disabled={saving || undefined} onClick={cancel}>Cancel</button>
        </div>
        {failed && <p role="alert" className="form-error">{failed === 'unconfirmed'
          ? 'The exam save could not be verified. Your entry is still here.'
          : 'Your exam could not be saved. Your entry is still here, so you can try again.'}</p>}
        <Field_ id="exam-name" label="Exam name" error={errors.name}>
          <input
            id="exam-name" readOnly={saving} ref={(el) => { refs.current.name = el; }} value={draft.name} autoComplete="off"
            onChange={(e) => set({ name: e.target.value })} {...describe('name', 'exam-name')}
          />
        </Field_>
        <Field_ id="exam-subject" label="Subject (optional)" error={errors.subject}>
          <input
            id="exam-subject" readOnly={saving} ref={(el) => { refs.current.subject = el; }} value={draft.subject} autoComplete="off"
            onChange={(e) => set({ subject: e.target.value })} {...describe('subject', 'exam-subject')}
          />
        </Field_>
        <Field_ id="exam-date" label="Exam date" error={errors.examDate}>
          <input
            id="exam-date" readOnly={saving} ref={(el) => { refs.current.examDate = el; }} type="date"
            min={exam && exam.examDate < today ? undefined : today}
            value={draft.examDate === 'invalid' ? '' : draft.examDate}
            onChange={(e) => set({ examDate: e.target.value || (e.target.validity.badInput ? 'invalid' : '') })}
            {...describe('examDate', 'exam-date')}
          />
        </Field_>
        <button type="submit" aria-keyshortcuts="Control+Enter Meta+Enter" className="primary-button" aria-disabled={saving || undefined}>{exam ? 'Save changes' : 'Save exam'}</button>
      </form>
    </Modal>
  );
}

export function StudyTools({ exams, readable, today, onSave, onGuardedAdd, onGuardedChange, paused, onEditor, onDirtyChange, onHold }: Props) {
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<Exam | null>(null);
  const [deleteFailed, setDeleteFailed] = useState<boolean | 'refused' | 'unconfirmed'>(false);
  const [deletePending, setDeletePending] = useState(false);
  const deleteScope = useRef<{ guarded: boolean; pending: boolean; unconfirmed: boolean } | null>(null);
  const [message, setMessage] = useState('');
  const root = useRef<HTMLElement>(null);

  // Leaving the route (or a remount) must not leave the page locked behind a dialog that is gone.
  useEffect(() => () => { deleteScope.current = null; onEditor(null); }, [onEditor]);

  const open = (next: Editing, mode: ExamMode) => { setMessage(''); setEditing(next); onEditor(mode); };
  const closeForm = () => { setEditing(null); onEditor(null); };
  const save = (next: Exam[]) => {
    const was = editing?.exam ? 'Exam updated.' : 'Exam saved.';
    if (!onSave(next)) return false;
    closeForm();
    setMessage(was);
    return true;
  };
  const saveGuardedAdd = onGuardedAdd && (async (exam: Exam) => {
    if (!await onGuardedAdd(exam)) return false;
    closeForm();
    setMessage('Exam saved.');
    return true;
  });
  const saveGuardedChange = onGuardedChange && (async (intent: ExamChange) => {
    if (!await onGuardedChange(intent)) return false;
    closeForm();
    setMessage('Exam updated.');
    return true;
  });
  const startRemove = (exam: Exam) => {
    deleteScope.current = { guarded: onGuardedChange !== undefined, pending: false, unconfirmed: false };
    setMessage('');
    setRemoving(exam);
    onEditor('delete');
  };
  const remove = (exam: Exam) => {
    // Next surviving row as displayed, else the previous one (focus target after deletion).
    const order = sortExams(exams, today).map((e) => e.id);
    const at = order.indexOf(exam.id);
    const survivor = order[at + 1] ?? order[at - 1];
    const complete = () => {
      flushSync(() => {
        deleteScope.current = null;
        setRemoving(null);
        setMessage('Exam deleted.');
        setDeleteFailed(false);
        setDeletePending(false);
        onEditor(null);
      });
      // The opener is gone; hand focus to a surviving row, else to Add exam.
      const target = (survivor && root.current?.querySelector<HTMLElement>(`[data-exam-edit="${survivor}"]`)) || root.current?.querySelector<HTMLElement>('[data-exam-add]');
      target?.focus();
    };
    const scope = deleteScope.current;
    if (scope?.guarded) {
      if (scope.pending || scope.unconfirmed) return;
      if (!onGuardedChange) { scope.unconfirmed = true; setDeleteFailed('unconfirmed'); return; }
      scope.pending = true;
      setDeletePending(true);
      void onGuardedChange({ kind: 'delete', previous: exam }).then(saved => {
        if (deleteScope.current !== scope) return;
        if (saved) complete();
        else setDeleteFailed('refused');
      }, () => {
        if (deleteScope.current === scope) { scope.unconfirmed = true; setDeleteFailed('unconfirmed'); }
      }).finally(() => {
        scope.pending = false;
        if (deleteScope.current === scope) setDeletePending(false);
      });
      return;
    }
    if (!onSave(exams.filter((e) => e.id !== exam.id))) { setDeleteFailed(true); return; }
    complete();
  };
  const cancelRemove = () => {
    if (deleteScope.current?.pending) return;
    deleteScope.current = null;
    setRemoving(null); setDeleteFailed(false); onEditor(null);
  };

  return (
    <section className="tools" aria-labelledby="exams-title" ref={root}
      onClickCapture={(event) => {
        // WebKit leaves pointer-activated buttons unfocused. Capture the opener
        // before Modal mounts, including Cancel inside the portaled editor.
        if (event.target instanceof HTMLButtonElement) event.target.focus();
      }}>
      <div className="section-head">
        <svg className="exam-art" viewBox="0 0 120 96" fill="none" aria-hidden="true">
          <g stroke="#242220" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" transform="rotate(-6 60 48)">
            <rect x="14" y="15" width="88" height="73" rx="10" fill="#EADAC6"/>
            <rect x="14" y="10" width="88" height="73" rx="10" fill="#FFFEFB"/>
            <path fill="#E8857A" d="M14 31V20q0-10 10-10h68q10 0 10 10v11Z"/>
            <path d="M33 4v15M58 4v15M83 4v15"/>
            <path stroke="#8A837A" strokeWidth="7" d="M31 45h3m14 0h3m14 0h3m14 0h3M31 62h3m14 0h3"/>
            <circle cx="88" cy="69" r="20" fill="#E5B567"/>
            <path d="m78 69 7 7 13-15"/>
          </g>
        </svg>
        <h2 id="exams-title">Exams</h2>
        {readable && <button type="button" className="primary-button" data-exam-add onClick={() => open({}, 'add')}>Add exam</button>}
      </div>
      <p role="status" className="tools-message">{message}</p>
      {!readable ? (
        <p className="empty">Tally cannot read saved exams right now. Adding, editing and deleting exams are unavailable here.</p>
      ) : exams.length === 0 ? (
        <p className="empty">No exams yet. Add one to see a countdown on your Dashboard.</p>
      ) : (
        <ul className="exam-list">
          {sortExams(exams, today).map((exam) => {
            const days = daysUntil(exam.examDate, today);
            const metadataId = `exam-details-${exam.id}`;
            return (
              <li key={exam.id} className={days < 0 ? 'exam exam-past' : 'exam'}>
                <div className="exam-main">
                  <strong className="exam-name">{exam.name}</strong>
                  <span className="exam-meta" id={metadataId}>{[exam.subject, formatDateLong(exam.examDate)].filter(Boolean).join(' · ')}</span>
                </div>
                <span className="exam-count" data-today={days === 0}>{countdownLabel(days)}</span>
                <div className="exam-actions">
                  <button type="button" className="text-button" aria-label={`Edit ${exam.name}`} aria-describedby={metadataId} data-exam-edit={exam.id} onClick={() => open({ exam }, 'edit')}>Edit</button>
                  <button type="button" className="text-button destructive" aria-label={`Delete ${exam.name}`} aria-describedby={metadataId} onClick={() => startRemove(exam)}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {/* Portaled: the page behind the dialogs is inert while one is open. */}
      {editing && createPortal(
        <ExamForm exam={editing.exam} exams={exams} today={today} onSave={save} onGuardedAdd={saveGuardedAdd} onGuardedChange={saveGuardedChange} onClose={closeForm} onHold={onHold} onDirtyChange={onDirtyChange} paused={paused} />,
        document.body,
      )}
      {removing && createPortal(
        <Modal labelledBy="exam-delete-title" className="confirm" onEscape={cancelRemove}>
          <h2 id="exam-delete-title">Delete this exam?</h2>
          <p className="delete-what">
            <strong>{removing.name}</strong>
            <span>{[removing.subject, formatDateLong(removing.examDate)].filter(Boolean).join(' · ')}</span>
          </p>
          {deleteFailed && <p role="alert" className="form-error">{deleteFailed === 'unconfirmed'
            ? 'Deletion could not be verified. Close this confirmation and reload to check your exams.'
            : deleteFailed === 'refused' ? 'This deletion was not applied. Reload to check the saved exam.'
              : 'The exam could not be deleted. It is still saved.'}</p>}
          <div className="confirm-actions">
            <button type="button" className="text-button" aria-disabled={deletePending || undefined} onClick={cancelRemove}>Keep exam</button>
            <button type="button" className="primary-button danger-button" aria-disabled={deletePending || deleteFailed === 'unconfirmed' || undefined} onClick={() => remove(removing)}>Delete exam</button>
          </div>
        </Modal>,
        document.body,
      )}
    </section>
  );
}
