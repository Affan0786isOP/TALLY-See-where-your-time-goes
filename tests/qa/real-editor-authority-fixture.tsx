import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import type { Session } from '../../src/domain/session';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import { sameAuthorityStamp, type AuthorityReceipt, type AuthorityStamp } from '../../src/storage/studyAuthorityModel';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

type Submit = NonNullable<ComponentProps<typeof App>['guardedAddSession']>;
type Proof = Pick<AuthorityReceipt, 'token' | 'effect' | 'before'>;
const db = createStudyAuthorityDatabase(window.indexedDB, 'real-editor');
const profile = 'fictional-real-editor';
const today = '2026-12-19';
const seed: Session = {
  id: 'f32b5969-cc1c-4896-9643-521958c7e86b',
  createdAt: 1, studyDate: today, subject: 'Fictional baseline', minutes: 20, confidence: 3,
};

declare global {
  interface Window {
    qaAtomicEditorBarrier: (token: string) => Promise<void>;
    qaAtomicEditor: {
      read: typeof db.read;
      readReceipt: typeof db.readReceipt;
      fallbackWrites: string[];
      attempts: Array<{ proof: Proof; subject: string; decision?: string }>;
      opened?: AuthorityStamp;
    };
  }
}

function bindEditor(root: HTMLElement): Submit {
  let opened: AuthorityStamp | undefined;
  let opening = false;
  let dispatching = false;
  root.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (dispatching || !button || !/^\+?\s*Add session$/.test(button.textContent?.trim() ?? '')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (opening) return;
    opening = true;
    opened = undefined;
    void db.read().then(result => {
      if (!button.isConnected || result.status !== 'committed' || result.value.stamp.profile !== profile) return;
      opened = Object.freeze({ ...result.value.stamp });
      window.qaAtomicEditor.opened = opened;
      dispatching = true;
      try { button.click(); } finally { dispatching = false; }
    }).finally(() => { opening = false; });
  }, { capture: true });

  return async intent => {
    // Do not acquire a fresh stamp at submit or silently rebase a refused draft.
    const expected = opened;
    if (!expected) return { status: 'refused' };
    const proof: Proof = { token: intent.id, effect: 'add-session', before: expected };
    const attempt: (typeof window.qaAtomicEditor.attempts)[number] = { proof, subject: intent.subject };
    window.qaAtomicEditor.attempts.push(attempt);
    // Test runner may synchronize two saves but cannot choose a result or write data.
    await window.qaAtomicEditorBarrier(proof.token);
    const result = await db.mutate({ token: proof.token, expected, command: { kind: 'add-session', session: intent } });
    attempt.decision = result.status === 'blocked' ? result.reason : result.status;
    if (result.status === 'blocked') return { status: 'refused' };
    if (result.status !== 'committed' && result.status !== 'uncertain') throw new Error('QA save was not verified.');
    const verified = await db.readReceipt(proof);
    const snapshot = await db.read();
    if (verified.status !== 'committed' || !verified.value || snapshot.status !== 'committed'
      || !sameAuthorityStamp(verified.value.after, snapshot.value.stamp)
      || (result.status === 'committed' && !sameAuthorityStamp(result.value.after, verified.value.after))) {
      throw new Error('QA save readback was not verified.');
    }
    return { status: 'committed', sessions: snapshot.value.data.sessions };
  };
}

async function mount() {
  const root = document.getElementById('root')!;
  const app = createRoot(root);
  window.qaAtomicEditor = { read: db.read, readReceipt: db.readReceipt, attempts: [], fallbackWrites: [] };
  try {
    if (new URLSearchParams(location.search).get('seed') === 'fictional') {
      const initialized = await db.initialize(profile, {
        schemaVersion: 1, sessions: [seed], goalMinutes: 600, exams: [], theme: 'system',
      });
      if (initialized.status !== 'committed') throw new Error('Fixture initialization refused.');
    }
    const opened = await db.read();
    if (opened.status !== 'committed' || opened.value.stamp.profile !== profile) throw new Error('Fixture profile unavailable.');
    const forbid = (operation: string) => {
      window.qaAtomicEditor.fallbackWrites.push(operation);
      return false;
    };
    const { data } = opened.value;
    const storage: ShellStorage = {
      load: () => ({ ...data, sessions: [...data.sessions], exams: [...data.exams], notice: null }),
      saveSessions: () => forbid('sessions'), saveGoal: () => forbid('goal'),
      saveTheme: () => forbid('theme'), saveExams: () => forbid('exams'),
    };
    const guardedAddSession = bindEditor(root);
    app.render(
      <StrictMode>
        <App storage={storage} now={() => new Date(today + 'T12:00:00+05:30')} guardedAddSession={guardedAddSession} />
      </StrictMode>,
    );
  } catch {
    app.render(<p role="alert">The synthetic authority profile could not be verified.</p>);
  }
}

void mount();
