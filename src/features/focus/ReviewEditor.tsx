import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { formatDateLong, isStudyDate } from '../../domain/calendar';
import { normalizeSubject } from '../../domain/entry';
import {
  focusReviewEntries,
  focusReviewOverCap,
  type FocusReviewEntry,
} from '../../domain/focusTimer';
import { whole, type Session } from '../../domain/session';
import type { PendingReview } from '../../storage/profileFocus';
import type { EntryEdit, ReviewDraft } from '../../storage/reviewDraft';
import type { ProfileCommand } from '../../storage/profileModel';

export type ReviewEditorProps = {
  draft: PendingReview;
  sessions: readonly Session[];
  busy: boolean;
  onCommand: (command: ProfileCommand) => Promise<boolean>;
};

type EntryErrors = Partial<Record<keyof EntryEdit, string>>;

// Closing a panel or switching pending runs unmounts its editor. Only Keep draft
// persists these fields beyond the mounted timer.
const ReviewEdits = createContext<Map<string, ReviewDraft> | null>(null);

export function ReviewDraftScope({ children, reviewIds, reviewDrafts }: {
  children: ReactNode;
  reviewIds?: readonly string[];
  reviewDrafts?: Map<string, ReviewDraft>;
}) {
  const [local] = useState(() => new Map<string, ReviewDraft>());
  const drafts = reviewDrafts ?? local;
  useEffect(() => {
    if (!reviewIds) return;
    const editable = new Set(reviewIds);
    for (const id of drafts.keys()) {
      if (!editable.has(id)) drafts.delete(id);
    }
  }, [drafts, reviewIds]);
  return <ReviewEdits.Provider value={drafts}>{children}</ReviewEdits.Provider>;
}

const DAY_MINUTES = 1440;
const CONFIDENCE_LEVELS = ['1', '2', '3', '4', '5'] as const;

function createUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  const raw = hex.join('');
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
}

function entryKey(view: 'grouped' | 'separate', entry: FocusReviewEntry): string {
  return `${view}:${entry.rounds.join(',')}`;
}

function defaultEdit(entry: FocusReviewEntry): EntryEdit {
  return {
    subject: entry.subject,
    topic: entry.topic,
    minutes: String(entry.minutes),
    studyDate: entry.studyDate,
    confidence: '',
  };
}

function validateEntry(edit: EntryEdit): { errors: EntryErrors; minutes: number | null } {
  const errors: EntryErrors = {};

  const subject = normalizeSubject(edit.subject);
  if (!subject) {
    errors.subject = 'Subject is required.';
  } else if ([...subject].length > 60) {
    errors.subject = 'Use 60 characters or fewer for the subject.';
  }

  const topic = edit.topic.trim();
  if ([...topic].length > 120) {
    errors.topic = 'Use 120 characters or fewer for the topic.';
  }

  const rawMinutes = edit.minutes.trim();
  let minutes: number | null = null;
  if (!rawMinutes) {
    errors.minutes = 'Study duration is required.';
  } else if (!/^[0-9]+$/.test(rawMinutes) || !whole(Number(rawMinutes), DAY_MINUTES)) {
    errors.minutes = 'Enter a whole number from 1 to 1,440 minutes.';
  } else {
    minutes = Number(rawMinutes);
  }

  if (!edit.studyDate || !isStudyDate(edit.studyDate)) {
    errors.studyDate = 'Enter a valid study date.';
  }

  if (!/^[1-5]$/.test(edit.confidence)) {
    errors.confidence = 'Select a confidence rating.';
  }

  return { errors, minutes };
}

export function ReviewEditor({ draft, sessions, busy, onCommand }: ReviewEditorProps) {
  const headingId = useId();
  const drafts = useContext(ReviewEdits);
  const initial = drafts?.get(draft.review.runId) ?? draft.draft;
  const [prevRunId, setPrevRunId] = useState(draft.review.runId);
  const [view, setView] = useState<'grouped' | 'separate'>(initial?.view ?? 'grouped');
  const [excluded, setExcluded] = useState<readonly number[]>(initial?.excluded ?? []);
  const [edits, setEdits] = useState<Record<string, EntryEdit>>(initial?.edits ?? {});
  const [uuids, setUuids] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (draft.review.runId !== prevRunId) {
    setPrevRunId(draft.review.runId);
    setView(initial?.view ?? 'grouped');
    setExcluded(initial?.excluded ?? []);
    setEdits(initial?.edits ?? {});
    setUuids({});
    setSubmitError(null);
  }

  useEffect(() => {
    if (draft.batch) drafts?.delete(draft.review.runId);
    else drafts?.set(draft.review.runId, { view, excluded, edits });
  }, [drafts, draft.review.runId, draft.batch, view, excluded, edits]);

  if (draft.batch) {
    const { batch } = draft;
    return (
      <section className="focus-review-editor" aria-labelledby={headingId}>
        <h2 id={headingId}>Prepared study records</h2>
        {draft.review.checkElapsed && (
          <p className="focus-workspace__warning" role="status">
            Check elapsed time after returning to the timer.
          </p>
        )}
        <p>
          Review the prepared {batch.view} entries below before saving to History.
        </p>
        <ol>
          {batch.entries.map((entry) => (
            <li key={entry.id}>
              <strong>{entry.subject}</strong>
              {entry.topic ? ` · ${entry.topic}` : ''} · {entry.minutes} min · {entry.studyDate} · Confidence {entry.confidence}/5
            </li>
          ))}
        </ol>
        {submitError && (
          <p className="focus-workspace__error" role="alert">
            {submitError}
          </p>
        )}
        <div className="focus-workspace__actions">
          <button
            type="button"
            className="primary-button"
            disabled={busy}
            onClick={async () => {
              setSubmitError(null);
              const ok = await onCommand({
                kind: 'confirm-review',
                id: draft.review.runId,
                confirm: true,
              });
              if (!ok) {
                setSubmitError('Could not save to History. Please try again.');
              }
            }}
          >
            Save to History
          </button>
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={async () => {
              setSubmitError(null);
              const rows = focusReviewEntries(draft.review.rounds, batch.view, new Set(batch.excluded)).entries;
              const restored: Record<string, EntryEdit> = {};
              const ids: Record<string, string> = {};
              rows.forEach((row, i) => {
                const key = entryKey(batch.view, row);
                const value = batch.entries[i]!;
                restored[key] = { subject: value.subject, topic: value.topic ?? '', studyDate: value.studyDate,
                  minutes: String(value.minutes), confidence: String(value.confidence) };
                ids[key] = value.id;
              });
              setView(batch.view);
              setExcluded(batch.excluded);
              setEdits(restored);
              setUuids(ids);
              const ok = await onCommand({
                kind: 'reopen-review',
                id: draft.review.runId,
              });
              if (!ok) {
                setSubmitError('Could not reopen review for editing.');
              }
            }}
          >
            Edit again
          </button>
        </div>
      </section>
    );
  }

  const excludedSet = new Set(excluded);
  const derived = focusReviewEntries(draft.review.rounds, view, excludedSet);
  const totalMeasuredSeconds = Math.floor(derived.activeMs / 1000);

  const entryStates = derived.entries.map((entry) => {
    const key = entryKey(view, entry);
    const edit = edits[key] ?? defaultEdit(entry);
    const { errors, minutes } = validateEntry(edit);
    return { entry, key, edit, errors, minutes };
  });

  const validForCap = entryStates
    .filter((item): item is typeof item & { minutes: number } =>
      item.minutes !== null && isStudyDate(item.edit.studyDate),
    )
    .map((item) => ({ studyDate: item.edit.studyDate, minutes: item.minutes }));

  const overCapDates = new Set(focusReviewOverCap(validForCap, sessions));

  const hasEntryErrors = entryStates.some(
    (item) => Object.keys(item.errors).length > 0 || overCapDates.has(item.edit.studyDate),
  );
  const eligible = derived.entries.length > 0 && !hasEntryErrors;

  const updateEdit = (key: string, entry: FocusReviewEntry, patch: Partial<EntryEdit>) => {
    setSubmitError(null);
    setEdits((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? defaultEdit(entry)), ...patch },
    }));
  };

  const toggleRound = (roundNumber: number) => {
    setSubmitError(null);
    setExcluded((prev) =>
      prev.includes(roundNumber)
        ? prev.filter((item) => item !== roundNumber)
        : [...prev, roundNumber].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !eligible) return;

    setSubmitError(null);
    const nextUuids = { ...uuids };
    const entries: Session[] = entryStates.map(({ entry, key, edit, minutes }) => {
      if (!nextUuids[key]) {
        nextUuids[key] = createUuid();
      }
      const roundTimes = entry.rounds.map(
        (roundNum) => draft.review.rounds.find((r) => r.round === roundNum)?.endedAt ?? 0,
      );
      const createdAt = Math.max(0, ...roundTimes);
      const topic = edit.topic.trim();
      return {
        id: nextUuids[key]!,
        studyDate: edit.studyDate,
        createdAt,
        subject: normalizeSubject(edit.subject),
        ...(topic ? { topic } : {}),
        minutes: minutes!,
        confidence: Number(edit.confidence),
      };
    });
    setUuids(nextUuids);

    const ok = await onCommand({
      kind: 'prepare-review',
      id: draft.review.runId,
      view,
      excluded: [...excluded].sort((a, b) => a - b),
      entries,
    });
    if (!ok) {
      setSubmitError('Could not prepare review. Check your entries and try again.');
    }
  };

  return (
    <section className="focus-review-editor" aria-labelledby={headingId}>
      <h2 id={headingId}>Review focus session</h2>
      {drafts && <p>Closing this panel keeps your edits here. Choose Keep draft to save your edits across reloads.</p>}
      {draft.review.checkElapsed && (
        <p className="focus-workspace__warning" role="status">
          Check elapsed time after returning to the timer.
        </p>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="focus-workspace__modes">
          <legend>Entry layout</legend>
          <div className="focus-workspace__mode-options">
            <label className="focus-workspace__mode">
              <input
                type="radio"
                className="sr-only"
                name={`review-view-${headingId}`}
                value="grouped"
                checked={view === 'grouped'}
                disabled={busy}
                onChange={() => {
                  setSubmitError(null);
                  setView('grouped');
                }}
              />
              <span>Grouped</span>
            </label>
            <label className="focus-workspace__mode">
              <input
                type="radio"
                className="sr-only"
                name={`review-view-${headingId}`}
                value="separate"
                checked={view === 'separate'}
                disabled={busy}
                onChange={() => {
                  setSubmitError(null);
                  setView('separate');
                }}
              />
              <span>Separate</span>
            </label>
          </div>
        </fieldset>

        <fieldset className="focus-candidate-panel">
          <legend>Recorded rounds</legend>
          {draft.review.rounds.length === 0 ? (
            <p>No focus rounds were recorded.</p>
          ) : (
            draft.review.rounds.map((round) => {
              const seconds = Math.floor(round.activeMs / 1000);
              const included = !excludedSet.has(round.round);
              return (
                <label key={round.round}>
                  <input
                    type="checkbox"
                    checked={included}
                    disabled={busy}
                    onChange={() => toggleRound(round.round)}
                  />
                  <span>
                    Round {round.round}: {round.subject || 'Focus'}
                    {round.topic ? ` · ${round.topic}` : ''} · {seconds} sec · {round.studyDate}
                    {round.provenance === 'recovered' && ' (recovered)'}
                    {round.unfinished ? ' · Unfinished' : ''}
                  </span>
                </label>
              );
            })
          )}
          <p>
            Included measured time: {totalMeasuredSeconds} sec ({derived.proposedMinutes} min proposed)
          </p>
        </fieldset>

        {derived.entries.length === 0 ? (
          <p className="focus-workspace__error" role="status">
            No eligible sessions to save. Include at least 1 minute of focus time.
          </p>
        ) : (
          entryStates.map(({ entry, key, edit, errors }, index) => {
            const overCap = overCapDates.has(edit.studyDate);
            const subjectId = `${headingId}-subject-${index}`;
            const topicId = `${headingId}-topic-${index}`;
            const minutesId = `${headingId}-minutes-${index}`;
            const dateId = `${headingId}-date-${index}`;
            const measuredSeconds = Math.floor(entry.activeMs / 1000);

            return (
              <fieldset key={key} className="focus-candidate-panel">
                <legend>
                  Session {index + 1} (Rounds {entry.rounds.join(', ')} · {measuredSeconds} sec measured · {entry.studyDate})
                </legend>

                <label htmlFor={subjectId}>
                  Subject
                  <input
                    id={subjectId}
                    type="text"
                    value={edit.subject}
                    disabled={busy}
                    aria-invalid={Boolean(errors.subject)}
                    onChange={(e) => updateEdit(key, entry, { subject: e.currentTarget.value })}
                  />
                </label>
                {errors.subject && (
                  <p className="focus-workspace__error" role="alert">
                    {errors.subject}
                  </p>
                )}

                <label htmlFor={topicId}>
                  Topic (optional)
                  <input
                    id={topicId}
                    type="text"
                    value={edit.topic}
                    disabled={busy}
                    aria-invalid={Boolean(errors.topic)}
                    onChange={(e) => updateEdit(key, entry, { topic: e.currentTarget.value })}
                  />
                </label>
                {errors.topic && (
                  <p className="focus-workspace__error" role="alert">
                    {errors.topic}
                  </p>
                )}

                <label htmlFor={minutesId}>
                  Minutes
                  <input
                    id={minutesId}
                    type="text"
                    inputMode="numeric"
                    value={edit.minutes}
                    disabled={busy}
                    aria-invalid={Boolean(errors.minutes || overCap)}
                    onChange={(e) => updateEdit(key, entry, { minutes: e.currentTarget.value })}
                  />
                </label>
                {errors.minutes && (
                  <p className="focus-workspace__error" role="alert">
                    {errors.minutes}
                  </p>
                )}

                <label htmlFor={dateId}>
                  Study date
                  <input
                    id={dateId}
                    type="date"
                    value={edit.studyDate}
                    disabled={busy}
                    aria-invalid={Boolean(errors.studyDate || overCap)}
                    onChange={(e) => updateEdit(key, entry, { studyDate: e.currentTarget.value })}
                  />
                </label>
                {errors.studyDate && (
                  <p className="focus-workspace__error" role="alert">
                    {errors.studyDate}
                  </p>
                )}
                {overCap && (
                  <p className="focus-workspace__error" role="alert">
                    Daily cap of 1,440 minutes exceeded for {formatDateLong(edit.studyDate)}.
                  </p>
                )}

                <fieldset>
                  <legend>Confidence</legend>
                  <div>
                    {CONFIDENCE_LEVELS.map((level) => (
                      <label key={level}>
                        <input
                          type="radio"
                          name={`${headingId}-confidence-${key}`}
                          value={level}
                          checked={edit.confidence === level}
                          disabled={busy}
                          onChange={() => updateEdit(key, entry, { confidence: level })}
                        />
                        <span>{level}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {errors.confidence && (
                  <p className="focus-workspace__error" role="alert">
                    {errors.confidence}
                  </p>
                )}
              </fieldset>
            );
          })
        )}

        {submitError && (
          <p className="focus-workspace__error" role="alert">
            {submitError}
          </p>
        )}

        <div className="focus-workspace__actions">
          <button type="button" className="text-button" disabled={busy} onClick={async () => {
            setSubmitError(null);
            const ok = await onCommand({ kind: 'keep-review', id: draft.review.runId, draft: { view, excluded, edits } });
            if (ok) drafts?.delete(draft.review.runId);
            else setSubmitError('Draft unconfirmed. Keep a copy before leaving this review.');
          }}>Keep draft</button>
          <button type="submit" className="primary-button" disabled={busy || !eligible}>
            Review changes
          </button>
        </div>
      </form>
    </section>
  );
}
