import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { prepareProfileBackup } from '../../storage/profileBackup';
import type { ProfileState } from '../../storage/profileModel';
import { BackupSummary } from './BackupSummary';
import { startLocalDataDownload } from './startLocalDataDownload';

type Props = { read: () => Promise<ProfileState | null> };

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
    ...(settings ? [
      { label: 'Timer sound', value: settings.sound ? 'On' : 'Off' },
      { label: 'After starting', value: destinations[settings.destination] },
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

export function ProfileBackup({ read }: Props) {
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
    if (panel.kind !== 'ready') return;
    const { snapshot, draft } = panel;
    const mine = ++run.current;
    setAttempt({ kind: 'starting' });
    let fresh: ProfileState | null = null;
    try { fresh = await read(); } catch { /* treated as changed */ }
    if (mine !== run.current) return;
    const same = !!fresh && JSON.stringify(fresh) === snapshot;
    setAttempt(same && startLocalDataDownload(draft) === 'started'
      ? { kind: 'started', filename: draft.filename } : { kind: 'failed' });
  }

  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || panel.kind === 'closed' || event.defaultPrevented) return;
    event.preventDefault();
    cancel();
  }

  return (
    <>
      <button
        ref={opener} type="button" className="text-button" aria-expanded={panel.kind !== 'closed'}
        onClick={() => { void open(); }} onKeyDown={escape}
      >
        Back up
      </button>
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
        <BackupSummary inventory={inventoryOf(panel)} lastStart={{ kind: 'unavailable' }}
          attempt={attempt} onDownload={() => { void download(); }} onCancel={cancel} />
      )}
    </>
  );
}
