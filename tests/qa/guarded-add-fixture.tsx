import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import type { Session } from '../../src/domain/session';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

type GuardedAdd = NonNullable<ComponentProps<typeof App>['guardedAddSession']>;
declare global {
  interface Window {
    qaGuardedAdd: GuardedAdd;
    qaGuardedLoad: () => Promise<Session[]>;
    qaGuardedLocalWrites: string[];
  }
}

async function start() {
  const initial = await window.qaGuardedLoad();
  const localWrites: string[] = [];
  window.qaGuardedLocalWrites = localWrites;
  const refuseWrite = (kind: string) => {
    localWrites.push(kind);
    return false;
  };
  const storage: ShellStorage = {
    load: () => ({ theme: 'system', notice: null, sessions: [...initial], goalMinutes: 600 }),
    saveTheme: () => refuseWrite('theme'),
    saveSessions: () => refuseWrite('sessions'),
    saveGoal: () => refuseWrite('goal'),
    saveExams: () => refuseWrite('exams'),
  };
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App storage={storage} now={() => new Date('2026-12-16T12:00:00+05:30')} guardedAddSession={window.qaGuardedAdd} />
    </StrictMode>,
  );
}

void start();
