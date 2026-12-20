import { pomodoroSummary } from './pomodoroSummary';
import { transitions } from '../focus/transitionChoices';
import { formatDate, formatTime } from '../../domain/preferencesFormat';
import { toDateKey } from '../../domain/calendar';
import { ProfileUndo } from './ProfileUndo';
import { ProfileRestore } from './ProfileRestore';
import type { ActivityCommand } from '../../domain/backupActivity';
import { BackupReminder } from './BackupReminder';
import { useSyncExternalStore, useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { prepareProfileBackup } from '../../storage/profileBackup';
import type { ProfileState, ProfileCommand } from '../../storage/profileModel';
import { BackupSummary } from './BackupSummary';
import { startLocalDataDownload } from './startLocalDataDownload';

type Props = {
  expiredCopy?: () => 'expired' | 'clock' | undefined;
  read: () => Promise<ProfileState | null>;
  source: { subscribe(fn: () => void): () => void; read(): ProfileState };
  submit: (command: ActivityCommand | Extract<ProfileCommand, {kind: 'restore' | 'undo-restore' | 'discard-undo'}>, reviewed: ProfileState['stamp']) => Promise<boolean>;
};

type Draft = NonNullable<ReturnType<typeof prepareProfileBackup>>;
type Panel =
  | { kind: 'closed' }
  | { kind: 'loading' }
  | { kind: 'unavailable' }
  | { kind: 'ready'; snapshot: string; draft: Draft; profile: ProfileState };
type Attempt = ComponentProps<typeof BackupSummary>['attempt'];

const destinations = { focus: 'Focus page', mini: 'Mini timer', fullscreen: 'Full screen' } as const;

function inventoryOf({ profile, draft }: { profile: ProfileState; draft: Draft }) {
  const { data, focus, presets, settings } = profile;
  const focusSettings = [
    ...(profile.workspace?.plan ? [{ label: 'Study plan', value: 'Included' }] : []),
    ...(profile.workspace?.preferences ? [{ label: 'Personal preferences', value: 'Included' }] : []),
    ...(profile.workspace?.progress ? [{ label: 'Progress choices and rest days', value: 'Included' }] : []),
    ...(settings ? [
      { label: 'Timer sound', value: settings.sound ? 'On' : 'Off' },
      { label: 'After starting', value: destinations[settings.destination] },
      ...(settings.timing ? [{ label: 'Pomodoro timing', value: pomodoroSummary(settings.timing) }] : []),
      ...(settings.transitions ? [{ label: 'Pomodoro transitions',
        value: transitions.find(choice => choice.key === settings.transitions)!.label }] : []),
    ] : []),
    ...(presets?.pins.length ? [{ label: 'Pinned presets', value: String(presets.pins.length) }] : []),
  ];
  return {
    kind: 'ready', sessionCount: data.sessions.length, examCount: data.exams.length,
    pendingReviewCount: focus.pending.length, goalMinutes: data.goalMinutes, theme: data.theme,
    focusSettings, presetCount: presets?.items.length ?? 0,
    excludedTimer: focus.run ? (focus.run.phase.resumedAt === null ? 'paused' : 'running') : null,
    filename: draft.filename,
  } as const;
}

export function ProfileBackup({ read, source, submit, expiredCopy }: Props) {
  const live = useSyncExternalStore(source.subscribe, source.read);
  const expired = expiredCopy?.();
  const [unconfirmed, setUnconfirmed] = useState(false);
  const last = live.activity?.started ? new Date(live.activity.baselineMs) : null;
  const formats = live.workspace?.preferences?.formats;
  const lastStart = last ? { kind: 'known' as const, dateTime: last.toISOString(), dateLabel: formats
    ? formatDate(toDateKey(last), formats.date, 'en') + ' ' + formatTime(last, formats.time) : last.toLocaleDateString() }
    : { kind: 'none' as const };
  const [panel, setPanel] = useState<Panel>({ kind: 'closed' });
  const [attempt, setAttempt] = useState<Attempt>({ kind: 'idle' });
  const opener = useRef<HTMLButtonElement>(null);
  // Bumped by every open, cancel and unmount so a late read cannot update or download.
  const run = useRef(0);
  useEffect(() => () => { run.current += 1; }, []);

  async function open() {
    if (panel.kind !== 'closed') return;
    const mine = ++run.current;
    setAttempt({ kind: 'idle' });
    setPanel({ kind: 'loading' });
    let profile: ProfileState | null = null;
    try { profile = await read(); } catch { /* shown as unavailable */ }
    if (mine !== run.current) return;
    const when = new Date();
    const draft = profile && prepareProfileBackup(profile, when);
    setPanel(profile && draft
      ? { kind: 'ready', snapshot: JSON.stringify(profile), draft, profile }
      : { kind: 'unavailable' });
  }

  function cancel() {
    run.current += 1;
    setPanel({ kind: 'closed' });
    setAttempt({ kind: 'idle' });
    opener.current?.focus();
  }

  async function download() {
    if (panel.kind !== 'ready' || attempt.kind === 'starting') return;
    const { snapshot, draft } = panel;
    const mine = ++run.current;
    setAttempt({ kind: 'starting' });
    let fresh: ProfileState | null = null;
    try { fresh = await read(); } catch { /* treated as changed */ }
    if (mine !== run.current) return;
    if (!fresh || JSON.stringify(fresh) !== snapshot || startLocalDataDownload(draft) !== 'started') {
      setAttempt({ kind: 'failed' });
      return;
    }
    setAttempt({ kind: 'started', filename: draft.filename });
    const timeMs = Date.now();
    // Only the writer that recorded the first start may ask for persistence.
    // A failed receipt or stale tab must not trigger a repeat permission prompt.
    const recorded = await submit({ kind: 'backup-start', timeMs }, fresh.stamp).catch(() => false);
    if (recorded && !fresh.activity?.started) {
      try { void navigator.storage?.persist?.().catch(() => false); }
      catch { /* A storage permission decision cannot undo a local download. */ }
    }
    if (mine !== run.current) return;
    setUnconfirmed(!recorded);
    if (recorded) {
      const updated = source.read();
      if (updated.stamp.profile !== fresh.stamp.profile || updated.stamp.epoch !== fresh.stamp.epoch
        || updated.stamp.revision !== fresh.stamp.revision + 1 || updated.activity?.baselineMs !== timeMs) return;
      setPanel({ ...panel, profile: updated, snapshot: JSON.stringify(updated) });
    }
  }

  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || panel.kind === 'closed' || event.defaultPrevented) return;
    event.preventDefault();
    cancel();
  }

  return (
    <>
      {panel.kind === 'closed' && <BackupReminder preferredSnooze={live.workspace?.preferences?.reminders.snoozeDays} activity={live.activity} onBackUp={() => void open()}
        submit={command => submit(command, live.stamp)} />}
      {unconfirmed && <p role="alert">Backup started. The date could not be verified. Check your file before continuing.</p>}
      <button
        ref={opener} type="button" className="text-button" aria-expanded={panel.kind !== 'closed'}
        onClick={() => { void open(); }} onKeyDown={escape}
      >
        Back up
      </button>
      {expired && !live.undo && <p role="status">
        {expired === 'clock' ? 'The device clock moved before the restore time.' : 'The undo deadline has passed.'}
        {' '}The undo copy was discarded. This restore is now permanent.
      </p>}
      {live.undo && <ProfileUndo key={live.undo.id} undo={live.undo}
        submit={(kind, id) => submit({ kind, id, confirm: true }, live.stamp)} />}
      {panel.kind === 'closed' && <ProfileRestore read={read}
        commit={(before, incoming) => submit({ kind: 'restore', incoming, confirm: true }, before.stamp)}
        onBackup={() => { opener.current?.focus(); void open(); }} />}
      {panel.kind === 'loading' && (
        <div onKeyDown={escape}>
          <p role="status">Checking saved data…</p>
          <button type="button" className="text-button" onClick={cancel}>Cancel</button>
        </div>
      )}
      {panel.kind === 'unavailable' && (
        <BackupSummary inventory={{ kind: 'unavailable' }} lastStart={{ kind: 'unavailable' }}
          attempt={attempt} onDownload={() => undefined} onCancel={cancel} />
      )}
      {panel.kind === 'ready' && (
        <BackupSummary inventory={inventoryOf(panel)} lastStart={lastStart}
          attempt={attempt} onDownload={() => { void download(); }} onCancel={cancel} />
      )}
    </>
  );
}
