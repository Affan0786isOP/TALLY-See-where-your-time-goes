import { hasConflict, isSession, whole, type Session } from '../../src/domain/session';

const DB = 'qa:sealed-profile-copy';
const SOURCE = 'qa-staged-source';
const TARGET = 'qa-copy-target';
const ROW = 'one';
const STAGED = 'fixture-snapshot';
const EMPTY = {
  version: 1, kind: 'verified-empty', profileId: 'fixture-target',
  generation: 'fixture-target-gen', revision: 0,
} as const;
const SOURCE_ROW = {
  id: '58bdaee7-3f72-4b47-8a77-e611f726f0d1', createdAt: 1, studyDate: '2026-12-16',
  subject: 'Fictional maths', topic: 'Synthetic notes', minutes: 24, confidence: 3,
  privateFixtureMetadata: 'never copy from a session',
};
const ORIGINAL = {
  sessions: [SOURCE_ROW], goalMinutes: 60, theme: 'dark',
  exams: [{ name: 'never copy an exam' }],
  focus: { status: 'never copy a timer' },
  internalPreview: 'never copy outer metadata',
};
const KNOWN = {
  version: 1, kind: 'sealed-source', id: STAGED,
  generation: 'fixture-source-gen', revision: 1, raw: JSON.stringify(ORIGINAL),
} as const;
type Source = {
  version: 1; kind: 'sealed-source'; id: string; generation: string; revision: number; raw: string;
};
type Profile = { sessions: readonly Session[]; goalMinutes: number; theme: 'system' | 'light' | 'dark' };
type View = { source: Source; target: typeof EMPTY; profile: Profile; confirmation: string };
type Snapshot = { source: unknown; target: unknown };
type Decision<T> = { result: T; writeSource?: object; writeTarget?: object; abortAfterTarget?: boolean };

declare global {
  interface Window {
    qaInspectSealedCopy: () => Promise<Snapshot>;
    qaChangeSealedCopy: (event: 'source-bytes' | 'source-revision' | 'target-unknown') => Promise<void>;
    qaSealedTargetCompleted: number;
    qaSealedAbortedRequest: number;
    qaSealedLegacyCalls: string[];
  }
}

function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false;
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(SOURCE);
      request.result.createObjectStore(TARGET);
    };
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('The fictional database cannot be opened.'));
    };
  });
}

async function transact<T>(mode: IDBTransactionMode, choose: (state: Snapshot) => Decision<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      // Both staged source and target are in the same fictional IndexedDB scope.
      const transaction = db.transaction([SOURCE, TARGET], mode);
      const source = transaction.objectStore(SOURCE);
      const target = transaction.objectStore(TARGET);
      const a = source.get(ROW);
      const b = target.get(ROW);
      let observed = 0;
      let outcome: Decision<T> | undefined;
      transaction.oncomplete = () => outcome
        ? resolve(outcome.result)
        : reject(new Error('No completed fixture decision.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Fictional copy transaction aborted.'));
      const check = () => {
        if (++observed !== 2) return;
        try {
          outcome = choose({ source: a.result as unknown, target: b.result as unknown });
          if (outcome.writeSource) source.put(outcome.writeSource, ROW);
          if (outcome.writeTarget) {
            const write = target.put(outcome.writeTarget, ROW);
            if (outcome.abortAfterTarget) write.onsuccess = () => {
              window.qaSealedAbortedRequest++;
              transaction.abort();
            };
          }
        } catch {
          transaction.abort();
        }
      };
      a.onsuccess = check;
      b.onsuccess = check;
    });
  } finally {
    db.close();
  }
}

const inspect = () => transact('readonly', result => ({ result }));

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function emptyTarget(value: unknown): value is typeof EMPTY {
  const target = record(value);
  return !!target && Reflect.ownKeys(target).length === Object.keys(EMPTY).length
    && Object.entries(EMPTY).every(([key, value]) => Object.hasOwn(target, key) && target[key] === value);
}

function asSource(value: unknown): Source | null {
  const data = record(value);
  const keys = ['version', 'kind', 'id', 'generation', 'revision', 'raw'];
  if (!data || Reflect.ownKeys(data).length !== keys.length || !keys.every(key => Object.hasOwn(data, key))
      || data.version !== 1 || data.kind !== 'sealed-source' || data.id !== STAGED
      || data.generation !== KNOWN.generation || !whole(data.revision, Number.MAX_SAFE_INTEGER)
      || typeof data.raw !== 'string') return null;
  return {
    version: 1, kind: 'sealed-source', id: STAGED, generation: data.generation, revision: data.revision, raw: data.raw,
  };
}

function allowlisted(raw: string): Profile | null {
  try {
    const data = record(JSON.parse(raw));
    if (!data || !Array.isArray(data.sessions)
        || !whole(data.goalMinutes, 10_080)
        || (data.theme !== 'system' && data.theme !== 'light' && data.theme !== 'dark')) return null;
    const sessions: unknown[] = [...data.sessions];
    if (!sessions.every(isSession) || hasConflict(sessions)
        || new Set(sessions.map(row => row.id.toLowerCase())).size !== sessions.length) return null;
    return {
      sessions: sessions.map(({ id, createdAt, studyDate, subject, topic, minutes, confidence }) => ({
        id, createdAt, studyDate, subject, ...(topic === undefined ? {} : { topic }), minutes, confidence,
      })),
      goalMinutes: data.goalMinutes,
      theme: data.theme,
    };
  } catch {
    return null;
  }
}

function sameSource(a: Source, b: Source) {
  return a.version === b.version && a.kind === b.kind && a.id === b.id
    && a.generation === b.generation && a.revision === b.revision && a.raw === b.raw;
}

async function seedOnce() {
  await transact('readwrite', ({ source, target }) => {
    if (source !== undefined || target !== undefined) throw new Error('Fixture already initialized.');
    return { result: undefined, writeSource: KNOWN, writeTarget: EMPTY };
  });
}

async function change(event: 'source-bytes' | 'source-revision' | 'target-unknown') {
  await transact('readwrite', ({ source }) => {
    if (event === 'target-unknown') return { result: undefined, writeTarget: { unexpected: true } };
    const previous = asSource(source);
    if (!previous) throw new Error('Fixture source disappeared.');
    if (event === 'source-revision') {
      return { result: undefined, writeSource: { ...previous, revision: previous.revision + 1 } };
    }
    return { result: undefined, writeSource: { ...previous, raw: previous.raw + ' ' } };
  });
}

async function preview() {
  const { source, target } = await inspect();
  const staged = asSource(source);
  const profile = staged && allowlisted(staged.raw);
  if (!staged || !profile || !emptyTarget(target)) return null;
  return Object.freeze({
    source: Object.freeze(staged), target: Object.freeze({ ...target }),
    profile: Object.freeze({ ...profile, sessions: Object.freeze(profile.sessions.map(value => Object.freeze(value))) }),
    confirmation: crypto.randomUUID(),
  });
}

async function copy(view: View, token: string, consent: string, abortAfterTarget: boolean) {
  if (token !== view.confirmation || consent !== 'COPY') return 'incorrect-confirmation';
  type CopyResult =
    | { status: 'queued'; record: object }
    | { status: 'source-changed' | 'target-not-empty' };
  const result = await transact<CopyResult>('readwrite', ({ source, target }) => {
    const staged = asSource(source);
    if (!staged || !sameSource(staged, view.source)) return { result: { status: 'source-changed' } };
    if (!emptyTarget(target) || JSON.stringify(target) !== JSON.stringify(view.target)) {
      return { result: { status: 'target-not-empty' } };
    }
    const completed = {
      ...view.target,
      kind: 'copied',
      revision: 1,
      source: { id: view.source.id, generation: view.source.generation, revision: view.source.revision },
      profile: view.profile,
    };
    // Only the target is changed; no background copy, no merge, and no reads or
    // writes of the old profile. A request success does not acknowledge a copy.
    return { result: { status: 'queued', record: completed }, writeTarget: completed, abortAfterTarget };
  });
  if (result.status !== 'queued') return result.status;
  const fresh = await inspect();
  if (JSON.stringify(fresh.target) !== JSON.stringify(result.record)) throw new Error('Cannot verify copied fixture.');
  window.qaSealedTargetCompleted++;
  return 'copied';
}

async function start() {
  const params = new URLSearchParams(location.search);
  const status = document.querySelector<HTMLParagraphElement>('#copy-status')!;
  const review = document.querySelector<HTMLElement>('#review')!;
  const summary = document.querySelector<HTMLParagraphElement>('#summary')!;
  const consent = document.querySelector<HTMLInputElement>('#consent')!;
  const confirmation = document.querySelector<HTMLFormElement>('#confirmation')!;
  const previewButton = document.querySelector<HTMLButtonElement>('#preview')!;
  const confirmButton = document.querySelector<HTMLButtonElement>('#confirm')!;
  const cancelButton = document.querySelector<HTMLButtonElement>('#cancel')!;
  let active: View | null = null;
  let busy = false;
  let token = '';

  window.qaSealedTargetCompleted = 0;
  window.qaSealedAbortedRequest = 0;
  window.qaInspectSealedCopy = inspect;
  window.qaChangeSealedCopy = params.has('qa-controls') ? change :
    () => Promise.reject(new Error('External fixture edits not enabled here.'));
  const close = () => {
    active = null;
    token = '';
    consent.value = '';
    review.hidden = true;
  };
  try {
    if (params.has('seed')) await seedOnce();
    previewButton.disabled = false;
  } catch {
    status.textContent = 'Fictional setup could not be verified.';
  }
  previewButton.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    close();
    void preview().then((view) => {
      active = view;
      if (!view) {
        status.textContent = 'Snapshot or verified empty destination is unavailable.';
        return;
      }
      token = view.confirmation;
      status.textContent = 'Preview only. No copy has been made.';
      summary.textContent = [
        view.profile.sessions.map(row => row.subject).join(', '),
        view.profile.goalMinutes + ' minute weekly goal',
        view.profile.theme + ' theme',
      ].join(' · ');
      review.hidden = false;
    }, () => { status.textContent = 'Snapshot or verified empty destination is unavailable.'; })
      .finally(() => { busy = false; });
  });
  cancelButton.addEventListener('click', () => {
    if (busy) return;
    close();
    status.textContent = 'Copy cancelled.';
  });
  confirmation.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!active || busy) return;
    busy = true;
    confirmButton.disabled = true;
    void copy(active, token, consent.value, params.get('fault') === 'abort').then((outcome) => {
      switch (outcome) {
        case 'incorrect-confirmation': status.textContent = 'Type COPY exactly. Nothing was copied.'; break;
        case 'source-changed': status.textContent = 'The staged snapshot changed. Nothing was copied.'; close(); break;
        case 'target-not-empty': status.textContent = 'The destination is no longer verified empty. Nothing was copied.'; close(); break;
        case 'copied': status.textContent = 'Copy confirmed in the fictional destination.'; close(); break;
      }
    }, () => {
      status.textContent = 'The copy could not be confirmed.';
      close();
    }).finally(() => { busy = false; confirmButton.disabled = false; });
  });
}

void start();
