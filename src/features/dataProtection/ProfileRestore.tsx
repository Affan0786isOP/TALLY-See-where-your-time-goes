import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MAX_TALLY_BACKUP_BYTES } from '../../domain/backupEnvelope';
import { formatDuration } from '../../domain/week';
import { inspectProfileBackup } from '../../storage/profileBackup';
import type { ProfileState } from '../../storage/profileModel';
import { projectRestore, type RestoreProjection } from '../../storage/restoreProjection';
import { nextStamp } from '../../storage/studyAuthorityModel';
import { pomodoroSummary } from './pomodoroSummary';
import { transitions } from '../focus/transitionChoices';
import { capacityAdvice, projectRestoreSize } from '../../storage/restoreCapacity';
import './restore-preview.css';

type Props = {
  read: () => Promise<ProfileState | null>;
  commit: (before: ProfileState, incoming: ProfileState) => Promise<boolean>;
  onBackup: () => void;
};

type Preview = { before: ProfileState; incoming: ProfileState; projection: RestoreProjection };
function CapacityNotice({ before, incoming }: Preview) {
  const [notice, setNotice] = useState('Checking available storage...');
  useEffect(() => {
    let active = true;
    async function check() {
      const unknown = 'Storage capacity is unknown. Back up this device first in case there is too little space.';
      try {
        const estimate = await navigator.storage?.estimate?.();
        if (!active) return;
        const advice = capacityAdvice(estimate ? projectRestoreSize(before, incoming, Date.now()) : null, estimate);
        setNotice(advice === 'warning'
          ? 'Restore and Undo could use at least 80% of available site storage. Back up this device first or free up space.'
          : advice === 'below-threshold'
            ? 'Estimated usage is below the storage warning level. The browser may still refuse the restore.'
            : unknown);
      } catch {
        if (active) setNotice(unknown);
      }
    }
    void check();
    return () => { active = false; };
  }, [before, incoming]);
  return <p role="status">{notice}</p>;
}

type Step = 'idle' | 'busy' | 'preview' | 'committing';

const themeLabel = { system: 'System', light: 'Light', dark: 'Dark' } as const;
const destinationLabel = { focus: 'Focus page', mini: 'Mini timer', fullscreen: 'Full screen' } as const;

function settingsText(settings: ProfileState['settings']) {
  return settings ? `Sound ${settings.sound ? 'on' : 'off'}, opens ${destinationLabel[settings.destination]}` : 'None saved';
}

const invalidFile = 'This file is not a complete, valid Tally backup. Nothing was changed. Choose another file.';
// Refusals that need a different next step. Anything else is a damaged or incomplete file.
const refusals: Record<string, string> = {
  empty: 'This file is empty. Nothing was changed. Choose another file.',
  'not-tally': 'This file is not a Tally backup. Nothing was changed. Choose a backup downloaded from Tally.',
  'newer-version': 'This backup was made by a newer version of Tally. Nothing was changed. Open it in the newer version.',
  'unsupported-version': 'This backup uses a format version Tally cannot restore. Nothing was changed. Choose another file.',
  'too-large': 'This file is larger than 5 MB. Choose a smaller Tally backup.',
};

type Shown = Pick<ProfileState, 'data' | 'focus' | 'settings' | 'presets' | 'workspace'>;

const transitionsText = (settings: ProfileState['settings']) =>
  transitions.find(choice => choice.key === settings?.transitions)?.label ?? 'Not set';

function rows(before: Shown, after: Shown): [string, ReactNode, ReactNode][] {
  return [
    ['Saved sessions', before.data.sessions.length, after.data.sessions.length],
    ['Exams', before.data.exams.length, after.data.exams.length],
    ['Weekly goal', formatDuration(before.data.goalMinutes), formatDuration(after.data.goalMinutes)],
    ['Theme', themeLabel[before.data.theme], themeLabel[after.data.theme]],
    ['Study plan', before.workspace?.plan ? 'Saved' : 'None', after.workspace?.plan ? 'Saved' : 'None'],
    ['Personal preferences', before.workspace?.preferences ? 'Saved' : 'Default', after.workspace?.preferences ? 'Saved' : 'Default'],
    ['Progress choices', before.workspace?.progress ? 'Saved' : 'Default', after.workspace?.progress ? 'Saved' : 'Default'],
    ['Focus settings', settingsText(before.settings), settingsText(after.settings)],
    ['Pomodoro timing', pomodoroSummary(before.settings?.timing), pomodoroSummary(after.settings?.timing)],
    ['Pomodoro transitions', transitionsText(before.settings), transitionsText(after.settings)],
    ['Focus presets', before.presets?.items.length ?? 0, after.presets?.items.length ?? 0],
    ['Pending reviews', before.focus.pending.length, after.focus.pending.length],
  ];
}

function reviewCounts({ before, incoming, projection }: Preview) {
  const device = new Set(before.focus.pending.map(item => item.review.runId));
  const kept = projection.focus.pending.filter(item => device.has(item.review.runId)).length;
  const added = projection.focus.pending.length - kept;
  const fromBackup = incoming.focus.pending.filter(item => !device.has(item.review.runId)).length;
  return {
    retained: kept,
    added,
    sameRun: incoming.focus.pending.length - fromBackup,
    alreadySaved: fromBackup - added + (before.focus.pending.length - kept),
  };
}

/**
 * Restore a verified backup file over this device. The file is checked first;
 * device data is read only when Restore is clicked, and nothing is written
 * until the person confirms the exact preview, which `commit` re-verifies.
 */
export function ProfileRestore({ read, commit, onBackup }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const restoreButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ticket = useRef(0);
  const refocus = useRef(false);
  const [file, setFile] = useState<{ name: string; incoming: ProfileState } | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [understood, setUnderstood] = useState(false);

  // Late results from an unmounted or cancelled request are ignored.
  useEffect(() => () => { ticket.current += 1; }, []);
  useEffect(() => { if (step === 'preview') heading.current?.focus(); }, [step]);
  // Focus the control that started the step only once the preview has unmounted it.
  useEffect(() => {
    if (step !== 'idle' || preview || !refocus.current) return;
    refocus.current = false;
    (file ? restoreButton : input).current?.focus();
  }, [step, preview, file]);

  function reset(next: string | null = null) {
    setStep('idle');
    setPreview(null);
    setUnderstood(false);
    setNotice(next);
  }

  function cancel() {
    if (step === 'committing') return;
    ticket.current += 1;
    refocus.current = true;
    reset();
  }

  async function choose(chosen: File) {
    const mine = ++ticket.current;
    setFile(null);
    reset();
    if (chosen.size > MAX_TALLY_BACKUP_BYTES) { setNotice(refusals['too-large'] ?? invalidFile); return; }
    setStep('busy');
    let bytes: Uint8Array;
    try { bytes = new Uint8Array(await chosen.arrayBuffer()); }
    catch { if (mine === ticket.current) reset('The file could not be read. Choose the backup again to retry.'); return; }
    if (mine !== ticket.current) return;
    let sessionNotice: string | undefined;
    const inspected = inspectProfileBackup(bytes, ({ problemCount, problems }) => {
      const details = problems.map(problem => {
        if (problem.code === 'not-an-array') return 'The session list is invalid.';
        const row = `Session ${problem.index + 1}`;
        if (problem.code === 'duplicate-id') return `${row} has a duplicate ID.`;
        if (problem.code === 'daily-minutes-exceeded') return `${row} takes the daily total above 1,440 minutes.`;
        return `${row} is invalid.`;
      });
      sessionNotice = `${problemCount} session problem${problemCount === 1 ? '' : 's'}. ${details.join(' ')} Nothing was changed. Choose another file.`;
    });
    if (inspected.kind !== 'validated') {
      reset(sessionNotice ?? refusals[inspected.kind] ?? invalidFile);
      return;
    }
    setFile({ name: chosen.name, incoming: inspected.profile });
    reset();
  }

  async function review() {
    if (!file || step !== 'idle') return;
    const mine = ++ticket.current;
    setStep('busy');
    setNotice(null);
    let before: ProfileState | null;
    try { before = await read(); } catch { before = null; }
    if (mine !== ticket.current) return;
    if (!before) { reset('Your saved data could not be verified. Restore is unavailable until Tally can read it safely.'); return; }
    if (before.focus.run) { reset('A Focus timer is running or paused on this device. Finish it, then preview this backup again.'); return; }
    const next = nextStamp(before.stamp, 'restore');
    const projection = next && projectRestore(before, file.incoming, next);
    if (!projection) {
      reset('This backup cannot be restored over this device\u2019s current Focus reviews. Nothing was changed.');
      return;
    }
    setPreview({ before, incoming: file.incoming, projection });
    setUnderstood(false);
    setStep('preview');
  }

  async function confirm() {
    if (!preview || !understood || step !== 'preview') return;
    const mine = ++ticket.current;
    setStep('committing');
    let done: boolean;
    try { done = await commit(preview.before, preview.incoming); } catch { done = false; }
    if (mine !== ticket.current) return;
    if (done) { window.location.reload(); return; }
    refocus.current = true;
    reset('Restore could not be confirmed. Reload and check your records before trying again.');
  }

  const counts = preview && reviewCounts(preview);
  const busy = step === 'busy' || step === 'committing';

  return (
    <section aria-labelledby={`${id}-title`} onKeyDown={(event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || step === 'committing' || (step === 'idle' && !preview)) return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }}>
      <h2 id={`${id}-title`}>Restore a Tally backup</h2>
      <p id={`${id}-privacy`}>Choose a local JSON file. Nothing is uploaded, and nothing changes until you confirm.</p>
      <label htmlFor={`${id}-input`}>Backup file</label>{' '}
      <input id={`${id}-input`} ref={input} type="file" accept=".json,application/json" disabled={busy}
        aria-describedby={`${id}-privacy`}
        onChange={(event) => {
          const chosen = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (chosen) void choose(chosen);
        }} />
      <p role="status">{step === 'busy' ? 'Checking…' : step === 'committing' ? 'Restoring…' : ''}</p>
      {notice && <p className="restore-preview__warning" role="alert">{notice}</p>}
      {file && !preview && (
        <p>
          <strong>File:</strong> {file.name}{' '}
          <button ref={restoreButton} type="button" className="primary-button" disabled={busy} onClick={() => void review()}>Restore</button>
        </p>
      )}
      {preview && counts && (
        <div className="restore-preview" role="group" aria-labelledby={`${id}-preview`}>
          <h3 id={`${id}-preview`} ref={heading} tabIndex={-1}>Restore preview</h3>
          <p className="restore-preview__filename"><strong>File:</strong> {file?.name}</p>
          <p>Only the separate profile changes. Your original profile stays separate.</p>
          <p>Undo lasts until your next edit or seven days, whichever comes first. Restoring again replaces any existing Undo copy.</p>
          <p>Restore replaces saved sessions, exams, your weekly goal, theme, Focus settings, presets, study plan, progress choices and preferences on this device. It does not merge study records.</p>
          <CapacityNotice {...preview} />
          <table className="restore-preview__counts">
            <caption>What would change</caption>
            <thead><tr><th scope="col">Item</th><th scope="col">This device</th><th scope="col">After restore</th></tr></thead>
            <tbody>
              {rows(preview.before, preview.projection)
                .map(([label, now, after]) => <tr key={label}><th scope="row">{label}</th><td>{now}</td><td>{after}</td></tr>)}
            </tbody>
          </table>
          <div className="restore-preview__reviews">
            <h4>Pending reviews</h4>
            <p>Pending reviews do not count as study time until you confirm them.</p>
            <dl>
              <div><dt>Device reviews retained</dt><dd>{counts.retained}</dd></div>
              <div><dt>Reviews added from backup</dt><dd>{counts.added}</dd></div>
              <div><dt>Backup reviews skipped because this device already has that run</dt><dd>{counts.sameRun}</dd></div>
              <div><dt>Reviews dropped because their sessions are already saved</dt><dd>{counts.alreadySaved}</dd></div>
            </dl>
          </div>
          <p>Running or paused timers are not included in backups and cannot be restored. No timer is running or paused on this device now.</p>
          <p>Replacing your data removes any previous Undo copy. You can undo this restore for seven days or until your next edit.</p>
          {preview.projection.focus.pending.length > 0 && <p>Older backups may lack links between Focus reviews and History. Check History before confirming retained reviews.</p>}
          <button className="text-button restore-preview__backup-first" type="button" disabled={busy} onClick={onBackup}>Back up this device first</button>
          <div className="restore-preview__replace">
            <label>
              <input type="checkbox" checked={understood} disabled={busy} onChange={(event) => setUnderstood(event.currentTarget.checked)} />{' '}
              I understand this replaces the data on this device with this backup.
            </label>
            <button type="button" className="primary-button" disabled={!understood || busy} onClick={() => void confirm()}>
              Replace with this backup
            </button>
          </div>
          <footer className="restore-preview__actions">
            <button className="text-button" type="button" disabled={step === 'committing'} onClick={cancel}>Cancel</button>
          </footer>
        </div>
      )}
    </section>
  );
}
