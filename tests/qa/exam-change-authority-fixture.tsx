import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import type { Exam } from '../../src/domain/exam';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import { sameAuthorityStamp, type AuthorityReceipt, type AuthorityRequest, type AuthorityState } from '../../src/storage/studyAuthorityModel';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

type Change = NonNullable<ComponentProps<typeof App>['guardedChangeExam']>;
type Proof = Pick<AuthorityReceipt, 'token' | 'effect' | 'before'>;
type Attempt = { proof: Proof; decision?: string };
const db = createStudyAuthorityDatabase(window.indexedDB, 'exam-change');
const profile = 'fictional-exam-change';
const today = '2026-12-19';
const seed: Exam = {
  id: '4eed5079-909d-402c-aaf4-4e29e44a216b',
  name: 'Fictional baseline exam', subject: 'Synthetic baseline subject', examDate: '2026-12-20',
};

declare global {
  interface Window {
    qaExamChange: {
      read: typeof db.read;
      readReceipt: typeof db.readReceipt;
      fallbackWrites: string[];
      attempts: Attempt[];
      opened?: AuthorityState['stamp'];
    };
  }
}

function bindExamEditor(root: HTMLElement): Change {
  let opened: AuthorityState | undefined;
  let opening = false;
  let dispatching = false;
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button || dispatching || !(button.hasAttribute('data-exam-edit')
      || button.matches('.exam-actions .destructive'))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (opening) return;
    opening = true;
    opened = undefined;
    void db.read().then(result => {
      if (!button.isConnected || result.status !== 'committed' || result.value.stamp.profile !== profile) return;
      opened = structuredClone(result.value);
      window.qaExamChange.opened = { ...opened.stamp };
      dispatching = true;
      try { button.click(); } finally { dispatching = false; }
    }).finally(() => { opening = false; });
  }, { capture: true });

  return async intent => {
    // Do not acquire a fresh stamp at submit or silently rebase a refused draft.
    const before = opened;
    const prior = intent.previous;
    if (!before?.data.exams.some(exam => exam.id === prior.id && exam.name === prior.name
      && exam.subject === prior.subject && exam.examDate === prior.examDate)) return { status: 'refused' };
    const expected = before.stamp;
    const proof: Proof = {
      token: crypto.randomUUID(), effect: intent.kind === 'edit' ? 'edit-exam' : 'delete-exam', before: expected,
    };
    const attempt: Attempt = { proof };
    window.qaExamChange.attempts.push(attempt);
    const proposal: AuthorityRequest = {
      token: proof.token,
      expected,
      command: intent.kind === 'edit' ? { kind: 'edit-exam', exam: { ...intent.next } }
        : { kind: 'delete-exam', id: prior.id },
    };
    const result = await db.mutate(proposal);
    attempt.decision = result.status === 'blocked' ? result.reason : result.status;
    if (result.status === 'blocked') return { status: 'refused' };
    if (result.status !== 'committed' && result.status !== 'uncertain') throw new Error('QA exam could not be verified.');
    const snapshot = await db.verifyMutation(before, proposal);
    if (snapshot.status !== 'committed'
      || (result.status === 'committed' && !sameAuthorityStamp(result.value.after, snapshot.value.stamp))) {
      throw new Error('QA exam readback did not match.');
    }
    return { status: 'committed', exams: snapshot.value.data.exams };
  };
}

async function mount() {
  const element = document.getElementById('root')!;
  const app = createRoot(element);
  window.qaExamChange = { read: db.read, readReceipt: db.readReceipt, attempts: [], fallbackWrites: [] };
  try {
    if (new URLSearchParams(location.search).get('seed') === 'fictional') {
      const initialized = await db.initialize(profile, {
        schemaVersion: 1,
        sessions: [{ id: 'f32b5969-cc1c-4896-9643-521958c7e86b', createdAt: 1, studyDate: today,
          subject: 'Fictional session', minutes: 60, confidence: 3 }],
        goalMinutes: 555, exams: [seed], theme: 'dark',
      });
      if (initialized.status !== 'committed') throw new Error('Fixture initialization refused.');
    }
    const opened = await db.read();
    if (opened.status !== 'committed' || opened.value.stamp.profile !== profile) throw new Error('Fixture profile unavailable.');
    const forbid = (operation: string) => {
      window.qaExamChange.fallbackWrites.push(operation);
      return false;
    };
    const { data } = opened.value;
    const storage: ShellStorage = {
      load: () => ({ ...data, sessions: [...data.sessions], exams: [...data.exams], notice: null }),
      saveSessions: () => forbid('sessions'), saveGoal: () => forbid('goal'),
      saveTheme: () => forbid('theme'), saveExams: () => forbid('exams'),
    };
    const guardedChangeExam = bindExamEditor(element);
    app.render(<StrictMode><App storage={storage} now={() => new Date(today + 'T12:00:00+05:30')}
      guardedChangeExam={guardedChangeExam} /></StrictMode>);
  } catch {
    app.render(<p role="alert">The synthetic authority profile could not be verified.</p>);
  }
}
void mount();
