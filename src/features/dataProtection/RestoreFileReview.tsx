import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

type View = { authority: Props; kind: 'checking' }
  | { authority: Props; kind: 'reviewed'; preview: RestorePreviewState };
const stale: RestorePreviewState = { kind: 'stale' };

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
  const authority = useMemo(() => ({ readDevice, subscribeDeviceChange }), [readDevice, subscribeDeviceChange]);
  const committedAuthority = useRef<Props | null>(null);
  const [view, setView] = useState<View>();
  const preview = view?.authority !== authority && view ? stale : view?.kind === 'reviewed' ? view.preview : undefined;
  const loading = view?.authority === authority && view.kind === 'checking';

  // Bind to function identities for both the read and peer invalidation source.
  // Render already drops old counts; the layout cleanup stops outstanding reads
  // before the new provider can be used. No provider change triggers a reread.
  useLayoutEffect(() => {
    committedAuthority.current = authority;
    const dispose = authority.subscribeDeviceChange(() => {
      if (committedAuthority.current !== authority) return;
      deviceChange.current += 1;
      setView((old) => old?.authority === authority && old.kind === 'reviewed' && old.preview.kind === 'verified'
        ? { ...old, preview: stale } : old);
    });
    return () => {
      committedAuthority.current = null;
      request.current += 1;
      dispose();
    };
  }, [authority]);

  const titleId = `${id}-title`;
  useEffect(() => {
    if (preview && focusResult.current) {
      focusResult.current = false;
      document.getElementById(titleId)?.focus();
    }
  }, [preview, titleId]);

  function captureDevice(): { observation: RestoreReviewDevice; fingerprint: string | null } {
    try {
      // A provider may return the same mutated object on its next read. Record
      // the first bytes now, and own the display copy rendered into the preview.
      const fingerprint = JSON.stringify(authority.readDevice());
      const observation = JSON.parse(fingerprint) as RestoreReviewDevice;
      return { observation, fingerprint };
    } catch {
      return { observation: { kind: 'unavailable', reason: 'device-read' }, fingerprint: null };
    }
  }

  function cancel() {
    request.current += 1;
    selected.current = null;
    focusResult.current = false;
    setView(undefined);
    input.current?.focus();
  }

  async function review(file: File) {
    selected.current = file;
    const ticket = ++request.current;
    const startedAt = deviceChange.current;
    setView({ authority, kind: 'checking' });
    function finish(result: RestorePreviewState) {
      if (ticket !== request.current || committedAuthority.current !== authority) return;
      const inputFocused = document.activeElement === input.current;
      // Never take focus from a different control after an asynchronous read.
      focusResult.current = inputFocused || document.activeElement === document.body;
      setView({ authority, kind: 'reviewed', preview: result });
    }
    if (file.size > MAX_TALLY_BACKUP_BYTES) {
      finish(refusalState('too-large'));
      return;
    }
    const before = captureDevice();
    let bytes: Uint8Array;
    try { bytes = new Uint8Array(await file.arrayBuffer()); }
    catch { finish({ kind: 'unavailable', reason: 'file-read' }); return; }
    if (ticket !== request.current || committedAuthority.current !== authority) return;
    const inspected = inspectPortableBackup(bytes);
    if (inspected.kind === 'blocked') { finish(refusalState(inspected.reason)); return; }
    if (before.observation.kind === 'unavailable') { finish(before.observation); return; }
    const current = captureDevice();
    const after = current.observation;
    if (after.kind === 'unavailable') { finish(after); return; }
    if (startedAt !== deviceChange.current || before.fingerprint !== current.fingerprint) {
      finish(stale);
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
