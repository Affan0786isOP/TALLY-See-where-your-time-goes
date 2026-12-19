import { useEffect, useId, useRef, useState } from 'react';
import { inspectPortableBackup } from '../../domain/portableBackup';
import { MAX_TALLY_BACKUP_BYTES } from '../../domain/backupEnvelope';
import { RestorePreview, type RestorePreviewState } from './RestorePreview';

type Verified = Extract<RestorePreviewState, { kind: 'verified' }>;
type DeviceUnavailable = Extract<RestorePreviewState, { kind: 'unavailable' }>['reason'];
export type RestoreReviewDevice =
  | { kind: 'unavailable'; reason: Exclude<DeviceUnavailable, 'file-read'> }
  | {
    kind: 'verified';
    // All shown device fields must come from a single verified revision.
    revision: string;
    before: Verified['before'];
    populated: boolean;
    timer: Verified['destinationTimer'];
  };
type Props = {
  readDevice: () => RestoreReviewDevice;
  subscribeDeviceChange: (listener: () => void) => () => void;
};

type Inspection = ReturnType<typeof inspectPortableBackup>;
type Refusal = Extract<Inspection, { kind: 'blocked' }>['reason'];
function refusalState(reason: Refusal): RestorePreviewState {
  switch (reason) {
    case 'empty':
    case 'invalid-encoding':
    case 'invalid-json': return { kind: 'invalid', error: { reason: 'unreadable-json' } };
    case 'too-large':
    case 'not-tally':
    case 'newer-version': return { kind: 'invalid', error: { reason } };
    default: {
      const problem = {
        'invalid-envelope': 'Required backup information is malformed or missing.',
        'unsupported-version': 'This file uses an unsupported backup format version.',
        'invalid-metadata': 'Backup version information or timestamp is invalid.',
        'invalid-primary': 'Saved records, exams, goal, or theme did not pass validation.',
        'unsupported-focus': 'This preview cannot verify the Focus data in this file.',
      }[reason];
      return { kind: 'invalid', error: { reason: 'invalid-fields', problemCount: 1, problems: [problem] } };
    }
  }
}

/** Local, read-only review. Never mounts a Restore writer or a recovery action. */
export function RestoreFileReview({ readDevice, subscribeDeviceChange }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const selected = useRef<File | null>(null);
  const request = useRef(0);
  const deviceChange = useRef(0);
  const focusResult = useRef(false);
  const [preview, setPreview] = useState<RestorePreviewState>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dispose = subscribeDeviceChange(() => {
      deviceChange.current += 1;
      setPreview((old) => old?.kind === 'verified' ? { kind: 'stale' } : old);
    });
    return () => {
      request.current += 1; // ignore any delayed read once the surface unmounts
      dispose();
    };
  }, [subscribeDeviceChange]);

  const titleId = `${id}-title`;
  useEffect(() => {
    if (preview && focusResult.current) {
      focusResult.current = false;
      document.getElementById(titleId)?.focus();
    }
  }, [preview, titleId]);

  function checkDevice(): RestoreReviewDevice {
    try { return readDevice(); }
    catch { return { kind: 'unavailable', reason: 'device-read' }; }
  }

  function cancel() {
    request.current += 1;
    selected.current = null;
    focusResult.current = false;
    setLoading(false);
    setPreview(undefined);
    input.current?.focus();
  }

  async function review(file: File) {
    selected.current = file;
    const ticket = ++request.current;
    const startedAt = deviceChange.current;
    setPreview(undefined);
    setLoading(true);
    function finish(result: RestorePreviewState) {
      if (ticket !== request.current) return;
      const inputFocused = document.activeElement === input.current;
      // Never take focus from a different control after an asynchronous read.
      focusResult.current = inputFocused || document.activeElement === document.body;
      setLoading(false);
      setPreview(result);
    }
    if (file.size > MAX_TALLY_BACKUP_BYTES) {
      finish(refusalState('too-large'));
      return;
    }
    const before = checkDevice();
    let bytes: Uint8Array;
    try { bytes = new Uint8Array(await file.arrayBuffer()); }
    catch { finish({ kind: 'unavailable', reason: 'file-read' }); return; }
    if (ticket !== request.current) return;
    const inspected = inspectPortableBackup(bytes);
    if (inspected.kind === 'blocked') { finish(refusalState(inspected.reason)); return; }
    if (before.kind === 'unavailable') { finish(before); return; }
    const after = checkDevice();
    if (after.kind === 'unavailable') { finish(after); return; }
    if (startedAt !== deviceChange.current || before.revision !== after.revision
      || JSON.stringify(before) !== JSON.stringify(after)) {
      finish({ kind: 'stale' });
      return;
    }

    // This candidate does not implement reconciliation against destination reviews.
    if (after.before.pendingReviews !== 0) { finish({ kind: 'unavailable', reason: 'device-read' }); return; }
    const { data } = inspected.envelope;
    finish({
      kind: 'verified', filename: file.name, before: after.before,
      populated: after.populated, destinationTimer: after.timer,
      after: { sessions: data.sessions.length, exams: data.exams.length, goalMinutes: data.goalMinutes, theme: data.theme,
        focusSettings: [], presets: 0, pendingReviews: after.before.pendingReviews },
      reviews: { retained: after.before.pendingReviews, added: 0, skippedIncomingSameId: 0, needsReconciliation: 0 },
    });
  }

  return (
    <section aria-labelledby={`${id}-pick-title`} onKeyDown={(event) => {
      if (event.key !== 'Escape' || (!preview && !loading) || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }}>
      <h2 id={`${id}-pick-title`}>Inspect a Tally backup</h2>
      <p id={`${id}-privacy`}>Choose a local JSON file. This preview does not upload it or change your data.</p>
      <label htmlFor={`${id}-input`}>Backup file</label>{' '}
      <input id={`${id}-input`} ref={input} type="file" accept=".json,application/json" aria-describedby={`${id}-privacy`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void review(file);
        }} />
      <p role="status">{loading ? 'Checking backup file…' : ''}</p>
      {loading && <button type="button" onClick={cancel}>Cancel inspection</button>}
      {preview && <RestorePreview state={preview} headingId={titleId} onCancel={cancel}
        onPreviewAgain={() => { if (selected.current) void review(selected.current); }} />}
    </section>
  );
}
