import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import type { Session } from '../../src/domain/session';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import { sameAuthorityStamp, type AuthorityReceipt, type AuthorityState } from '../../src/storage/studyAuthorityModel';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

type Save = NonNullable<ComponentProps<typeof App>['guardedGoal']>;
type Proof = Pick<AuthorityReceipt, 'token' | 'effect' | 'before'>;
type Attempt = { proof: Proof; minutes: number; decision?: string };
const db = createStudyAuthorityDatabase(window.indexedDB, 'goal-editor');
const profile = 'fictional-goal-editor';
const today = '2026-12-19';
const seed: Session = {
  id: 'f32b5969-cc1c-4896-9643-521958c7e86b', createdAt: 1, studyDate: today,
  subject: 'Fictional session', minutes: 60, confidence: 3,
};

declare global {
  interface Window {
    qaWaitForGoalWriter: (token: string) => Promise<void>;
    qaGoalEditor: {
      read: typeof db.read;
      readReceipt: typeof db.readReceipt;
      fallbackWrites: string[];
      attempts: Attempt[];
      opened?: AuthorityState['stamp'];
    };
  }
}

function bindGoalEditor(root: HTMLElement): Save {
  let opened: AuthorityState | undefined;
  let opening = false;
  let dispatching = false;
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button || dispatching || button.textContent?.trim() !== 'Edit goal') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (opening) return;
    opening = true;
    opened = undefined;
    void db.read().then(result => {
      if (!button.isConnected || result.status !== 'committed' || result.value.stamp.profile !== profile) return;
      opened = result.value;
      window.qaGoalEditor.opened = result.value.stamp;
      dispatching = true;
      try { button.click(); } finally { dispatching = false; }
    }).finally(() => { opening = false; });
  }, { capture: true });

  return async intent => {
    const atOpen = opened;
    if (!atOpen || atOpen.data.goalMinutes !== intent.previous) return { status: 'refused' };
    const proof: Proof = { token: crypto.randomUUID(), effect: 'set-goal', before: atOpen.stamp };
    const attempt: Attempt = { proof, minutes: intent.next };
    window.qaGoalEditor.attempts.push(attempt);
    await window.qaWaitForGoalWriter(proof.token);
    const result = await db.mutate({
      token: proof.token, expected: atOpen.stamp, command: { kind: 'set-goal', minutes: intent.next },
    });
    attempt.decision = result.status === 'blocked' ? result.reason : result.status;
    if (result.status === 'blocked') return { status: 'refused' };
    if (result.status !== 'committed' && result.status !== 'uncertain') throw new Error('QA goal could not be verified.');
    const verified = await db.readReceipt(proof);
    const readback = await db.read();
    if (verified.status !== 'committed' || !verified.value || readback.status !== 'committed'
      || !sameAuthorityStamp(verified.value.after, readback.value.stamp)
      || (result.status === 'committed' && !sameAuthorityStamp(result.value.after, verified.value.after))
      || readback.value.data.goalMinutes !== intent.next) throw new Error('QA goal readback did not match.');
    return { status: 'committed', goalMinutes: readback.value.data.goalMinutes };
  };
}

async function mount() {
  const element = document.getElementById('root')!;
  const app = createRoot(element);
  window.qaGoalEditor = { read: db.read, readReceipt: db.readReceipt, attempts: [], fallbackWrites: [] };
  try {
    if (new URLSearchParams(location.search).get('seed') === 'fictional') {
      const initialized = await db.initialize(profile, {
        schemaVersion: 1, sessions: [seed], goalMinutes: 600,
        exams: [{ id: '4eed5079-909d-402c-aaf4-4e29e44a216b', name: 'Synthetic exam', subject: 'Fictional', examDate: '2026-12-23' }],
        theme: 'light',
      });
      if (initialized.status !== 'committed') throw new Error('Fixture initialization refused.');
    }
    const opened = await db.read();
    if (opened.status !== 'committed' || opened.value.stamp.profile !== profile) throw new Error('Fixture profile unavailable.');
    const forbid = (operation: string) => {
      window.qaGoalEditor.fallbackWrites.push(operation);
      return false;
    };
    const { data } = opened.value;
    const storage: ShellStorage = {
      load: () => ({ ...data, sessions: [...data.sessions], exams: [...data.exams], notice: null }),
      saveSessions: () => forbid('sessions'), saveGoal: () => forbid('goal'),
      saveTheme: () => forbid('theme'), saveExams: () => forbid('exams'),
    };
    const guardedGoal = bindGoalEditor(element);
    app.render(<StrictMode><App storage={storage} now={() => new Date(today + 'T12:00:00+05:30')}
      guardedGoal={guardedGoal} /></StrictMode>);
  } catch {
    app.render(<p role="alert">The synthetic authority profile could not be verified.</p>);
  }
}
void mount();
