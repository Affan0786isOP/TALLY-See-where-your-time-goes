import { applyTheme, resolveTheme, systemPrefersDark, type ThemePref } from '../../src/app/theme';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import { sameAuthorityStamp, type AuthorityRequest, type AuthorityState } from '../../src/storage/studyAuthorityModel';

const db = createStudyAuthorityDatabase(indexedDB, 'qa-theme-proof');
const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
const status = document.querySelector('[role=status]')!;
let display: ThemePref = 'system';
let base: AuthorityState | null = null;
let busy = false;
let fault: 'none' | 'abort' = 'none';
let lateReturned = false;
const seed = {
  schemaVersion: 1, theme: 'dark', goalMinutes: 480,
  sessions: [{
    id: '58bdaee7-3f72-4b47-8a77-e611f726f0d1', studyDate: '2026-12-16', createdAt: 1,
    subject: 'Synthetic', minutes: 24, confidence: 3,
  }],
  exams: [{ id: '58bdaee7-3f72-4b47-8a77-e611f726f0d2', name: 'Synthetic exam', subject: 'Maths', examDate: '2026-12-23' }],
} as const;

function apply(pref: ThemePref) {
  display = pref;
  applyTheme(resolveTheme(pref, systemPrefersDark()));
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === pref));
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => apply(display));

function pending(disabled: boolean) {
  for (const button of buttons) button.disabled = disabled;
}

function adopt(value: AuthorityState) {
  base = value;
  apply(value.data.theme);
  status.textContent = 'Saved theme verified.';
}

async function boot() {
  const fault = new URLSearchParams(location.search).has('read-timeout');
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const read = fault
    ? new Promise<Awaited<ReturnType<typeof db.read>>>(resolve => {
      setTimeout(() => { void db.read().then(value => { lateReturned = true; resolve(value); }); }, 750);
    })
    : db.read();
  try {
    const result = await Promise.race([
      read,
      new Promise<{ status: 'timeout' }>(resolve => { deadline = setTimeout(() => resolve({ status: 'timeout' }), 440); }),
    ]);
    if (result.status === 'committed') adopt(result.value);
    else status.textContent = 'Saved theme unavailable. Using System.';
  } catch {
    status.textContent = 'Saved theme unavailable. Using System.';
  } finally {
    clearTimeout(deadline);
    pending(false);
  }
}

async function write(proposal: AuthorityRequest) {
  if (fault !== 'abort') return db.mutate(proposal);
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function(value: unknown, key?: IDBValidKey) {
    const request = original.call(this, value, key);
    request.addEventListener('success', () => this.transaction.abort(), { once: true });
    return request;
  };
  try { return await db.mutate(proposal); }
  finally { IDBObjectStore.prototype.put = original; }
}

async function choose(pref: ThemePref) {
  if (busy) return;
  apply(pref);
  const before = base;
  if (!before) { status.textContent = 'This theme is only shown here; it was not saved.'; return; }
  const proposal: AuthorityRequest = { command: { kind: 'set-theme', theme: pref }, expected: before.stamp, token: crypto.randomUUID() };
  const notSaved = () => {
    base = null; // fresh read on reload, never replay an uncertain/stale write
    status.textContent = 'This theme is only shown here; it was not saved.';
  };
  busy = true;
  status.textContent = 'Checking whether the theme was saved.';
  pending(true);
  try {
    const result = await write(proposal);
    if (result.status !== 'committed' && result.status !== 'uncertain') { notSaved(); return; }
    const fresh = await db.verifyMutation(before, proposal);
    const receipt = fresh.status === 'committed' ? fresh.value.receipts.at(-1) : undefined;
    if (fresh.status !== 'committed' || fresh.value.data.theme !== pref || receipt?.token !== proposal.token
      || receipt.effect !== 'set-theme' || !sameAuthorityStamp(receipt.before, proposal.expected)
      || !sameAuthorityStamp(receipt.after, fresh.value.stamp)) { notSaved(); return; }
    adopt(fresh.value);
  } catch { notSaved(); }
  finally { busy = false; pending(false); }
}

for (const button of buttons) button.addEventListener('click', () => {
  const pref = button.value;
  if (pref === 'system' || pref === 'light' || pref === 'dark') void choose(pref);
});

const api = {
  seed: () => db.initialize('fictional-theme-profile', seed),
  read: db.read,
  abortNext: () => { fault = 'abort'; },
  lateReturned: () => lateReturned,
};
declare global { interface Window { tallyQaThemeAuthority: typeof api; qaThemeLegacyTouches: string[] } }
window.tallyQaThemeAuthority = api;
void boot();
