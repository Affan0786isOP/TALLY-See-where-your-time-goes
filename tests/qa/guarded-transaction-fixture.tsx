import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../src/app/App';
import type { ShellStorage } from '../../src/app/state';
import { hasConflict, isSession, type Session } from '../../src/domain/session';
import {
  acknowledgeStudyWrite, finalizeStudyWrite, reserveStudyWrite,
  type StudyObservation, type StudyWriteReceipt,
} from '../../src/storage/studyWriteReceipt';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

// Fictional browser QA only. Nothing here reads or writes the app's storage keys.
const DATABASE = 'qa:fictional-guarded-app-db';
const RAW = 'qa:fictional-guarded-app-rows';
const STORE = 'fictional-receipts';
const RECORD = 'one-profile';
const GENERATION = 'fictional-qa-generation';
const REPLACEMENT_GENERATION = 'fictional-qa-replacement';
const TODAY = '2026-12-16';
const SEED: Session = {
  id: 'da9a651f-c2a5-4fd7-8d94-a5dad6a762ec', createdAt: 1,
  studyDate: TODAY, subject: 'Fictional baseline', minutes: 1439, confidence: 4,
};
const CHECK_DEADLINE_MS = 10_000;
type Ready = Extract<StudyWriteReceipt, { kind: 'ready' }>;
type GuardedAdd = NonNullable<ComponentProps<typeof App>['guardedAddSession']>;
type CapturedBytes = { raw: string; fingerprint: string };
type Evidence = { raw: string | null; receipt: unknown };
type Opened = { stamp: Ready; rows: readonly Session[] };

declare global {
  interface Window {
    qaAfterBrowserReservation: (token: string) => Promise<void>;
    qaInspectGuardedBrowser: () => Promise<Evidence>;
    qaFrozenOpenRevision: number | undefined;
    qaFrozenOpenGeneration: string | undefined;
    qaMountedFixtureRevision: number | undefined;
    qaReplaceFictionalProfile: () => Promise<void>;
    qaEditorMutationLog: string[];
    qaGuardedAttemptCount: number;
    qaGuardedFinishedCount: number;
    qaGuardedLastDecision: string;
    qaForbiddenDefaultWrites: string[];
  }
}

function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false;
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Fictional database blocked.'));
    };
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  choose: (current: unknown) => { value: T; next?: StudyWriteReceipt },
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const read = store.get(RECORD);
      let response: { value: T } | undefined;
      tx.oncomplete = () => response ? resolve(response.value) : reject(new Error('Missing transaction response.'));
      tx.onabort = () => reject(tx.error ?? new Error('Fictional transaction aborted.'));
      read.onsuccess = () => {
        try {
          const outcome = choose(read.result as unknown);
          response = { value: outcome.value };
          if (outcome.next) store.put(outcome.next, RECORD);
        } catch {
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

const readReceipt = () => transact('readonly', (current) => ({ value: current }));

async function sha256(raw: string) {
  const bytes = new TextEncoder().encode(raw);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

async function capture(): Promise<CapturedBytes | null> {
  const raw = localStorage.getItem(RAW);
  if (raw === null) return null;
  const fingerprint = await sha256(raw);
  // Repeated equal reads are not a cross-renderer freshness guarantee.
  return localStorage.getItem(RAW) === raw ? { raw, fingerprint } : null;
}

function asObservation(value: CapturedBytes | null): StudyObservation {
  return value ? { kind: 'read', fingerprint: value.fingerprint } : { kind: 'unavailable' };
}

function parse(raw: string): Session[] {
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.every(isSession) || hasConflict(rows)) throw new Error('Invalid fictional rows.');
  return rows;
}

async function seedOnce() {
  const raw = JSON.stringify([SEED]);
  const fingerprint = await sha256(raw);
  // This is fixture initialization, not product migration or recovery. A reload
  // never replaces a previously populated or ambiguous fictional profile.
  if (localStorage.getItem(RAW) !== null || await readReceipt() !== undefined) {
    throw new Error('Fictional profile already exists.');
  }
  localStorage.setItem(RAW, raw);
  await transact('readwrite', (current) => {
    if (current !== undefined) throw new Error('Concurrent fixture bootstrap.');
    return {
      value: undefined,
      next: { version: 1, kind: 'ready', generation: GENERATION, revision: 0, fingerprint, writeToken: null },
    };
  });
}

async function openProfile(): Promise<Opened> {
  const receipt = await readReceipt() as Ready | undefined;
  const bytes = await capture();
  // Dry-run the pure validator: no reservation and no side effects during opening.
  if (!receipt || receipt.kind !== 'ready' || !bytes) throw new Error('Fictional profile is unconfirmed.');
  const check = reserveStudyWrite(receipt, {
    expected: receipt, observation: asObservation(bytes),
    nextFingerprint: 'qa:synthetic-dry-run', writeToken: 'qa:synthetic-dry-run-marker',
  });
  if (check.kind !== 'reserve' || (receipt.generation !== GENERATION && receipt.generation !== REPLACEMENT_GENERATION)
      || JSON.stringify(await readReceipt()) !== JSON.stringify(receipt) || localStorage.getItem(RAW) !== bytes.raw) {
    throw new Error('Fictional profile cannot be verified.');
  }
  return { stamp: Object.freeze({ ...receipt }), rows: Object.freeze(parse(bytes.raw)) };
}

async function replaceFictionalProfile() {
  // Test-only simulated replacement, not an App reset or a recoverable reset
  // protocol. The test invokes it only with no reservation in flight.
  const old = await openProfile();
  if (old.stamp.generation !== GENERATION || old.stamp.revision !== 1) throw new Error('Unexpected fixture before reset.');
  const raw = '[]';
  const fingerprint = await sha256(raw);
  await transact('readwrite', (current) => {
    if (JSON.stringify(current) !== JSON.stringify(old.stamp)) throw new Error('Fictional state changed before replacement.');
    return {
      value: undefined,
      next: { version: 1, kind: 'ready', generation: REPLACEMENT_GENERATION, revision: 0, fingerprint, writeToken: null },
    };
  });
  localStorage.setItem(RAW, raw);
  const checked = await openProfile();
  if (checked.stamp.generation !== REPLACEMENT_GENERATION) throw new Error('Replacement not verified.');
}


function guardedAdd(opened: Opened, afterPrimaryFault: boolean): GuardedAdd {
  return (intent) => {
    window.qaGuardedAttemptCount++;
    let active = true;
    async function attempt(): ReturnType<GuardedAdd> {
      const rows = [...opened.rows, intent];
      if (!isSession(intent) || hasConflict(rows)) return { status: 'refused' };
      const post = JSON.stringify(rows);
      const nextFingerprint = await sha256(post);
      const observation = asObservation(await capture());
      const token = 'fictional-token:' + intent.id;
      const reservation = await transact('readwrite', (current) => {
        if (!active) throw new Error('Fixture deadline expired.');
        const result = reserveStudyWrite(current, { expected: opened.stamp, observation, writeToken: token, nextFingerprint });
        return { value: result, ...(result.kind === 'reserve' ? { next: result.next } : {}) };
      });
      if (!active) throw new Error('Fixture deadline expired.');
      if (reservation.kind !== 'reserve') {
        window.qaGuardedLastDecision = reservation.reason;
        return { status: 'refused' };
      }

      // Test runner can pause the browser owner but cannot decide or edit a receipt.
      await window.qaAfterBrowserReservation(token);
      const stillPending = await readReceipt() as StudyWriteReceipt | undefined;
      const beforeWrite = await capture();
      if (!active || stillPending?.kind !== 'pending' || stillPending.writeToken !== token
          || stillPending.fingerprint !== beforeWrite?.fingerprint
          || stillPending.nextFingerprint !== nextFingerprint) {
        throw new Error('Fictional primary write not verified.');
      }
      localStorage.setItem(RAW, post);
      if (afterPrimaryFault) throw new Error('Injected QA fault after fictional primary write.');
      const written = asObservation(await capture());
      const finalized = await transact('readwrite', (current) => {
        if (!active) throw new Error('Fixture deadline expired.');
        const result = finalizeStudyWrite(current, token, written);
        return { value: result, ...(result.kind === 'finalize' ? { next: result.next } : {}) };
      });
      if (finalized.kind !== 'finalize') throw new Error('Fictional receipt was not finalized.');
      const receipt = await readReceipt();
      const readBack = await capture();
      if (!active) throw new Error('Fixture deadline expired.');
      const acknowledged = acknowledgeStudyWrite(finalized.proof, { kind: 'committed', receipt }, asObservation(readBack));
      if (acknowledged.kind !== 'acknowledged' || readBack?.raw !== post) {
        throw new Error('Fictional save could not be confirmed.');
      }
      window.qaGuardedLastDecision = 'committed';
      return { status: 'committed', sessions: parse(readBack.raw) };
    }
    return new Promise((resolve, reject) => {
      const deadline = window.setTimeout(() => {
        active = false;
        window.qaGuardedLastDecision = 'unconfirmed';
        reject(new Error('Fictional save deadline could not confirm completion.'));
      }, CHECK_DEADLINE_MS);
      void attempt().then((outcome) => {
        window.qaGuardedFinishedCount++;
        window.clearTimeout(deadline);
        if (active) resolve(outcome);
      }, (error: unknown) => {
        window.qaGuardedFinishedCount++;
        window.clearTimeout(deadline);
        if (active) {
          window.qaGuardedLastDecision = 'unconfirmed';
          reject(error);
        }
      });
    });
  };
}

function bindFixtureEditor(root: HTMLElement, afterPrimaryFault: boolean): GuardedAdd {
  let reading = false;
  let redispatch = false;
  let submitOpenDraft: GuardedAdd | undefined;
  // Installed only on the isolated QA fixture; do not add runtime interception
  // or a writer to App. Redispatch to App's unchanged native activation once the
  // read-only boundary snapshot is verified.
  root.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (redispatch || !button || !/^\+?\s*Add session$/.test(button.textContent?.trim() ?? '')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (reading) return;
    reading = true;
    submitOpenDraft = undefined;
    window.qaFrozenOpenRevision = undefined;
    window.qaFrozenOpenGeneration = undefined;
    let pending = true;
    const timeout = window.setTimeout(() => {
      pending = false;
      reading = false;
      window.qaGuardedLastDecision = 'unconfirmed-open';
    }, CHECK_DEADLINE_MS);
    void openProfile().then((opened) => {
      if (!pending || !button.isConnected) return;
      const submit = guardedAdd(opened, afterPrimaryFault);
      let stale = false;
      submitOpenDraft = async (intent) => {
        if (stale) return { status: 'refused' };
        const outcome = await submit(intent);
        if (outcome.status === 'refused' && window.qaGuardedLastDecision === 'stale-draft') stale = true;
        return outcome;
      };
      window.qaFrozenOpenRevision = opened.stamp.revision;
      window.qaFrozenOpenGeneration = opened.stamp.generation;
      redispatch = true;
      try { button.click(); } finally { redispatch = false; }
    }, () => {
      if (pending) window.qaGuardedLastDecision = 'unconfirmed-open';
    }).finally(() => {
      window.clearTimeout(timeout);
      if (pending) reading = false;
    });
  }, { capture: true });
  return (intent) => submitOpenDraft ? submitOpenDraft(intent) : Promise.reject(new Error('No verified fixture editor.'));
}

async function start() {
  const params = new URLSearchParams(location.search);
  window.qaGuardedAttemptCount = 0;
  window.qaGuardedFinishedCount = 0;
  window.qaGuardedLastDecision = 'not-attempted';
  window.qaForbiddenDefaultWrites = [];
  window.qaInspectGuardedBrowser = async () => ({ receipt: await readReceipt(), raw: localStorage.getItem(RAW) });
  window.qaReplaceFictionalProfile = params.has('change-profile') ? replaceFictionalProfile :
    () => Promise.reject(new Error('Fictional replacement is not enabled.'));
  const holder = document.getElementById('root')!;
  const editorScope = params.has('editor-scope');
  const afterPrimaryFault = params.get('fault') === 'after-primary';
  const editorWriter = editorScope ? bindFixtureEditor(holder, afterPrimaryFault) : undefined;
  const root = createRoot(holder);
  try {
    if (params.has('seed')) await seedOnce();
    const opened = await openProfile();
    window.qaMountedFixtureRevision = opened.stamp.revision;
    if (!editorScope) {
      // The original QA mode freezes before App mount. Editor-scope mode does
      // not bind a writer until after an actual Add activation is verified.
      window.qaFrozenOpenRevision = opened.stamp.revision;
      window.qaFrozenOpenGeneration = opened.stamp.generation;
    }
    const forbid = (name: string) => {
      window.qaForbiddenDefaultWrites.push(name);
      return false;
    };
    const storage: ShellStorage = {
      load: () => ({ theme: 'system', notice: null, goalMinutes: 600, sessions: [...opened.rows] }),
      saveTheme: () => forbid('theme'), saveGoal: () => forbid('goal'),
      saveSessions: () => forbid('sessions'), saveExams: () => forbid('exams'),
    };
    root.render(<StrictMode>
      <App storage={storage} now={() => new Date('2026-12-16T12:00:00+05:30')}
        guardedAddSession={editorWriter ?? guardedAdd(opened, afterPrimaryFault)} />
    </StrictMode>);
  } catch {
    root.render(<p role="alert">Fictional profile is unconfirmed. The editor did not open.</p>);
  }
}

void start();
