import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { defaultPreferences } from '../../domain/preferences';
import type { ProfileState } from '../../storage/profileModel';
import type { WorkspaceCommand } from '../../storage/workspace';
import { Reports } from '../analytics/Reports';
import { Progress } from '../engagement/Progress';
import { Preferences } from '../personalization/Preferences';
import { Planning } from '../planning/Planning';

type Props = {
  today: string;
  onLogRevision?: (subject: string) => void;
  source: { subscribe(fn: () => void): () => void; read(): ProfileState };
  verify: () => Promise<boolean>;
  submit: (command: WorkspaceCommand, stamp: ProfileState['stamp']) => Promise<boolean>;
};

function Tool({ title, children }: { title: string; children: ReactNode }) {
  const [visited, setVisited] = useState(false);
  return <details onToggle={event => { if (event.currentTarget.open) setVisited(true); }}>
    <summary>{title}</summary>
    {visited && children}
  </details>;
}

export function WorkspaceTools({ source, today, onLogRevision, verify, submit }: Props) {
  const profile = useSyncExternalStore(source.subscribe, source.read);
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    let request = 0;
    const check = () => {
      const ticket = ++request;
      void verify().catch(() => false).then(ok => {
        if (active && request === ticket) setReady(ok);
      });
    };
    check();
    window.addEventListener('focus', check);
    window.addEventListener('storage', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      window.removeEventListener('focus', check);
      window.removeEventListener('storage', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [verify, profile]);
  if (ready === null) return <p role="status">Checking your study records…</p>;
  const { data, workspace, stamp } = profile;
  const preferences = workspace?.preferences ?? defaultPreferences();
  const save = (command: WorkspaceCommand) => ready ? submit(command, stamp) : Promise.resolve(false);
  return <>
    {!ready && <p role="alert">These records could not be verified. Copy any unsaved edits and reload before continuing.</p>}
    {ready && <Tool title="Study reports">
      <Reports sessions={data.sessions} today={today} goalMinutes={data.goalMinutes} weekStart={preferences.formats.weekStart} />
    </Tool>}
    <fieldset disabled={!ready} className="workspace-tools">
      <legend>Planning and settings</legend>
      <Tool title="Study plan">
        <Planning sessions={data.sessions} exams={data.exams} today={today} plan={workspace?.plan}
          onLogRevision={onLogRevision} save={value => save({ kind: 'study-plan', value })} />
      </Tool>
      <Tool title="Personal progress">
        <Progress verified={ready} sessions={data.sessions} today={today} options={workspace?.progress}
          save={value => save({ kind: 'progress-options', value })} />
      </Tool>
      <Tool title="Preferences">
        <Preferences preferences={{ ...preferences, theme: data.theme,
          reminders: { ...preferences.reminders, backupEnabled: profile.activity?.enabled ?? true } }}
          save={value => save({ kind: 'preferences', value })} />
      </Tool>
    </fieldset>
  </>;
}
