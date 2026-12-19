import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import type { Session } from '../../src/domain/session';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import { sameAuthorityStamp, type AuthorityReceipt, type AuthorityRequest, type AuthorityState } from '../../src/storage/studyAuthorityModel';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

type Change = NonNullable<ComponentProps<typeof App>['guardedChangeSession']>;
type Proof = Pick<AuthorityReceipt, 'token' | 'effect' | 'before'>;
type Attempt = { proof: Proof; decision: string };
const db = createStudyAuthorityDatabase(window.indexedDB, 'change-editor');
const profile = 'fictional-change-editor';
const today = '2026-12-19';
const seed: Session = {
  id: 'f32b5969-cc1c-4896-9643-521958c7e86b', createdAt: 1,
  studyDate: today, subject: 'Fictional baseline', topic: 'Original topic', minutes: 20, confidence: 3,
};

declare global {
  interface Window {
    qaChangeEditor: {
      read: typeof db.read;
      readReceipt: typeof db.readReceipt;
      fallbackWrites: string[];
      attempts: Attempt[];
      opened?: AuthorityState['stamp'];
    };
  }
}

function bindEditor(): Change {
  let opened: AuthorityState | undefined;
  let opening = false;
  let dispatching = false;
  document.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button || dispatching || !(button.matches('[data-edit]')
      || (button.closest('.actions-list') && /^(Edit|Delete) session$/.test(button.textContent?.trim() ?? '')))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (opening) return;
    opening = true;
    opened = undefined;
    void db.read().then(result => {
      if (!button.isConnected || result.status !== 'committed' || result.value.stamp.profile !== profile) return;
      opened = result.value;
      window.qaChangeEditor.opened = { ...opened.stamp };
      dispatching = true;
      try { button.click(); } finally { dispatching = false; }
    }).finally(() => { opening = false; });
  }, { capture: true });

  return async intent => {
    // Do not acquire a fresh stamp at submit or silently rebase a refused draft.
    const previous = intent.previous;
    const before = opened;
    if (!before || !before.data.sessions.some(row => row.id === previous.id
      && row.createdAt === previous.createdAt && row.studyDate === previous.studyDate && row.subject === previous.subject
      && (row.topic ?? '') === (previous.topic ?? '') && row.minutes === previous.minutes && row.confidence === previous.confidence)) {
      return { status: 'refused' };
    }
    const effect = intent.kind === 'edit' ? 'edit-session' : 'delete-session';
    const proof: Proof = { token: crypto.randomUUID(), effect, before: before.stamp };
    const proposal: AuthorityRequest = {
      token: proof.token, expected: before.stamp,
      command: intent.kind === 'edit'
        ? { kind: 'edit-session', session: intent.next }
        : { kind: 'delete-session', id: previous.id },
    };
    const result = await db.mutate(proposal);
    window.qaChangeEditor.attempts.push({
      proof, decision: result.status === 'blocked' ? result.reason : result.status,
    });
    if (result.status === 'blocked') return { status: 'refused' };
    if (result.status !== 'committed' && result.status !== 'uncertain') throw new Error('QA change was not verified.');
    const snapshot = await db.verifyMutation(before, proposal);
    if (snapshot.status !== 'committed'
      || (result.status === 'committed' && !sameAuthorityStamp(result.value.after, snapshot.value.stamp))) {
      throw new Error('QA change readback was not verified.');
    }
    return { status: 'committed', sessions: snapshot.value.data.sessions };
  };
}

async function mount() {
  const app = createRoot(document.getElementById('root')!);
  window.qaChangeEditor = { read: db.read, readReceipt: db.readReceipt, attempts: [], fallbackWrites: [] };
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
      window.qaChangeEditor.fallbackWrites.push(operation);
      return false;
    };
    const { data } = opened.value;
    const storage: ShellStorage = {
      load: () => ({ ...data, sessions: [...data.sessions], exams: [...data.exams], notice: null }),
      saveSessions: () => forbid('sessions'), saveGoal: () => forbid('goal'),
      saveTheme: () => forbid('theme'), saveExams: () => forbid('exams'),
    };
    const guardedChangeSession = bindEditor();
    app.render(<StrictMode><App storage={storage} now={() => new Date(today + 'T12:00:00+05:30')}
      guardedChangeSession={guardedChangeSession} /></StrictMode>);
  } catch {
    app.render(<p role="alert">The synthetic authority profile could not be verified.</p>);
  }
}
void mount();
