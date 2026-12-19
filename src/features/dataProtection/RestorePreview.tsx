import { useId, type ReactNode } from 'react';
import type { ThemePref } from '../../app/theme';
import { formatDuration } from '../../domain/week';
import './restore-preview.css';

type Snapshot = {
  sessions: number;
  exams: number;
  goalMinutes: number;
  theme: ThemePref;
  focusSettings: readonly { label: string; value: string }[];
  presets: number;
  pendingReviews: number;
};

type InvalidFile =
  | { reason: 'too-large' | 'unreadable-json' | 'not-tally' | 'newer-version' }
  | { reason: 'invalid-fields'; problemCount: number; problems: readonly string[] };

type UnavailableReason = 'file-read' | 'device-read' | 'no-coordination' | 'existing-recovery';

export type RestorePreviewState =
  | { kind: 'unavailable'; reason: UnavailableReason }
  | { kind: 'invalid'; error: InvalidFile }
  | { kind: 'stale' }
  | {
    kind: 'verified';
    filename: string;
    before: Snapshot;
    after: Snapshot;
    populated: boolean;
    destinationTimer: 'running' | 'paused' | null;
    reviews: {
      retained: number;
      added: number;
      skippedIncomingSameId: number;
      needsReconciliation: number;
    };
  };

type Props = {
  state: RestorePreviewState;
  onCancel: () => void;
  /** The host dialog can point aria-labelledby to this title. */
  headingId?: string;
  headingLevel?: 2 | 3;
  /** Request a fresh read and validation, not a restore. */
  onPreviewAgain?: () => void;
  /** Ask the enclosing feature to open the separate backup summary. */
  onBackupFirst?: () => void;
};

const themeLabel: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' };
const invalidText: Record<InvalidFile['reason'], string> = {
  'too-large': 'This file is larger than 5 MB. Choose a smaller Tally backup.',
  'unreadable-json': 'This backup could not be read as JSON. Choose a complete Tally backup.',
  'not-tally': 'This is not a Tally backup. Choose a JSON file created by Tally.',
  'newer-version': 'This backup was made by a newer Tally. Open that version to restore it.',
  'invalid-fields': 'Some records in this file are invalid. Restore is not available for this backup.',
};
const unavailableText: Record<UnavailableReason, string> = {
  'file-read': 'The file could not be read. Choose the backup again to retry.',
  'device-read': 'Your saved data could not be verified. Preview is unavailable until Tally can read it safely.',
  'no-coordination': 'Restore needs storage coordination across tabs. It is unavailable in this browser.',
  'existing-recovery': 'Another data operation is unfinished. Finish recovery before starting a new restore.',
};

function Settings({ items }: { items: Snapshot['focusSettings'] }) {
  if (!items.length) return <>None saved</>;
  return <ul className="restore-preview__settings">
    {items.map(({ label, value }) => <li key={label}><strong>{label}</strong>: {value}</li>)}
  </ul>;
}

function Counts({ before, after }: { before: Snapshot; after: Snapshot }) {
  const rows: readonly [string, ReactNode, ReactNode][] = [
    ['Saved sessions', before.sessions, after.sessions],
    ['Exams', before.exams, after.exams],
    ['Weekly goal', formatDuration(before.goalMinutes), formatDuration(after.goalMinutes)],
    ['Theme', themeLabel[before.theme], themeLabel[after.theme]],
    ['Focus settings', <Settings items={before.focusSettings} />, <Settings items={after.focusSettings} />],
    ['Focus presets', before.presets, after.presets],
    ['Pending reviews', before.pendingReviews, after.pendingReviews],
  ];

  return (
    <table className="restore-preview__counts">
      <caption>What would change</caption>
      <thead>
        <tr><th scope="col">Item</th><th scope="col">This device</th><th scope="col">After restore</th></tr>
      </thead>
      <tbody>
        {rows.map(([label, current, next]) => (
          <tr key={label}><th scope="row">{label}</th><td>{current}</td><td>{next}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function ReviewCounts({ reviews, Title }: {
  reviews: Extract<RestorePreviewState, { kind: 'verified' }>['reviews'];
  Title: 'h3' | 'h4';
}) {
  return (
    <div className="restore-preview__reviews">
      <Title>Pending reviews</Title>
      <p>Pending reviews do not count as study time until you confirm them.</p>
      <dl>
        <div><dt>Device reviews retained</dt><dd>{reviews.retained}</dd></div>
        <div><dt>Reviews added from backup</dt><dd>{reviews.added}</dd></div>
        <div><dt>Backup reviews skipped because the device already has that draft ID</dt><dd>{reviews.skippedIncomingSameId}</dd></div>
        <div><dt>Reviews that need checking before they can be confirmed</dt><dd>{reviews.needsReconciliation}</dd></div>
      </dl>
      {reviews.needsReconciliation > 0 && <p>Some of this may already be saved. Check these reviews before confirming them.</p>}
    </div>
  );
}

/**
 * Read-only content for the restore sheet. A future caller owns file validation,
 * trustworthy counts, dialog focus and same-revision confirmation under
 * coordination. There is intentionally no restore callback or side effect.
 */
export function RestorePreview({ state, onCancel, onPreviewAgain, onBackupFirst, headingId, headingLevel = 3 }: Props) {
  const id = useId();
  const statusId = `${id}-blocked`;
  const titleId = headingId ?? `${id}-title`;
  const Title = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <section className="restore-preview" aria-labelledby={titleId}>
      <header><Title id={titleId} tabIndex={-1}>Restore preview</Title></header>
      {state.kind === 'unavailable' && <p className="restore-preview__warning" role="alert">{unavailableText[state.reason]}</p>}
      {state.kind === 'invalid' && (
        <div className="restore-preview__warning" role="alert">
          <p>{invalidText[state.error.reason]}</p>
          {state.error.reason === 'invalid-fields' && (
            <>
              <p>{state.error.problemCount} {state.error.problemCount === 1 ? 'problem' : 'problems'} found.</p>
              {state.error.problems.length > 0 && <ul>{state.error.problems.slice(0, 3).map((message, index) => (
                <li key={`${index}:${message}`}>{message}</li>
              ))}</ul>}
            </>
          )}
        </div>
      )}
      {state.kind === 'stale' && (
        <p className="restore-preview__warning" role="alert">Your data changed after this preview. Preview the backup again before replacing anything.</p>
      )}
      {state.kind === 'verified' && (
        <>
          <p className="restore-preview__filename"><strong>File:</strong> {state.filename}</p>
          <p>Restore replaces saved sessions, exams, your weekly goal, theme, Focus settings and presets on this device. It does not merge study records.</p>
          <Counts before={state.before} after={state.after} />
          <ReviewCounts reviews={state.reviews} Title={headingLevel === 2 ? 'h3' : 'h4'} />
          <p>Running or paused timers are not included in backups and cannot be restored.</p>
          {state.destinationTimer && (
            <p className="restore-preview__warning" role="alert">
              A timer is {state.destinationTimer} on this device. Finish it before previewing this backup again.
            </p>
          )}
          {state.populated && onBackupFirst && (
            <button className="text-button restore-preview__backup-first" type="button" onClick={onBackupFirst}>Back up this device first</button>
          )}
          <div className="restore-preview__replace">
            <p id={statusId}>Replacement is disabled in this read-only preview.</p>
            <button type="button" className="primary-button" disabled aria-describedby={statusId}>Replace with this backup</button>
          </div>
        </>
      )}
      <footer className="restore-preview__actions">
        {state.kind === 'stale' && onPreviewAgain && (
          <button className="text-button" type="button" onClick={onPreviewAgain}>Preview again</button>
        )}
        <button className="text-button" type="button" onClick={onCancel}>Cancel</button>
      </footer>
    </section>
  );
}
