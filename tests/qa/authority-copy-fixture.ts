import { createExplicitStudyAuthorityCopy } from '../../src/storage/explicitStudyAuthorityCopy';
import { createStudyAuthorityDatabase } from '../../src/storage/studyAuthorityDatabase';
import type { AuthorityData } from '../../src/storage/studyAuthorityModel';

const key = 'tally.qa.copy.source';
const recoveryKey = 'tally.qa.copy.recovery';
const namespace = 'isolated-explicit-copy';
const sourceFixture: AuthorityData = {
  schemaVersion: 1,
  sessions: [{
    id: '58bdaee7-3f72-4b47-8a77-e611f726f0d1', studyDate: '2026-12-16', createdAt: 1,
    subject: 'Synthetic Maths', minutes: 24, confidence: 3,
  }],
  goalMinutes: 60, theme: 'dark',
  exams: [{ id: '58bdaee7-3f72-4b47-8a77-e611f726f0d2', name: 'Synthetic exam', subject: 'Maths', examDate: '2026-12-23' }],
};
const db = createStudyAuthorityDatabase(indexedDB, namespace);
let fault: 'none' | 'lose-ack' | 'source-drift-after-check' = 'none';
let attempted = 0;
let completed = 0;
const events: string[] = [];
const io = {
  read: () => { events.push('read-destination'); return db.read(); },
  async initialize(id: string, data?: AuthorityData) {
    attempted += 1;
    events.push('initialize');
    // Deliberately simulate a late old writer in this window. There is no
    // cross-store transaction spanning synthetic localStorage and IndexedDB.
    if (fault === 'source-drift-after-check') localStorage.setItem(key, (localStorage.getItem(key) ?? '') + ' ');
    const committed = await db.initialize(id, data);
    if (fault === 'lose-ack' && committed.status === 'committed') return { status: 'uncertain' as const };
    return committed;
  },
};
const raw = () => localStorage.getItem(key);
const copy = createExplicitStudyAuthorityCopy(() => {
  events.push('read-source');
  const value = raw();
  return value === null ? { kind: 'unavailable' }
    : { kind: 'read', raw: value, recovery: localStorage.getItem(recoveryKey) === null ? 'absent' : 'present' };
}, io, () => crypto.randomUUID());

const api = {
  preview: copy.preview,
  cancel: copy.cancel,
  async confirm(id: string, consent: string) {
    const result = await copy.confirm(id, consent);
    if (result.status === 'copied') completed += 1;
    return result;
  },
  readTarget: db.read,
  initializeCompetitor: () => db.initialize('other-confirmed-profile', { ...sourceFixture, goalMinutes: 100 }),
  fixtureData: sourceFixture,
  state: () => ({ raw: raw(), attempted, completed, events: events.slice() }),
  seed: () => { localStorage.setItem(key, JSON.stringify({ ...sourceFixture, timer: null })); },
  drift: () => { localStorage.setItem(key, (raw() ?? '') + ' '); },
  recovery: () => { localStorage.setItem(recoveryKey, 'synthetic recovery'); },
  selectFault: (value: typeof fault) => { fault = value; },
};
declare global { interface Window { tallyAuthorityCopyQa: typeof api; authorityCopyLegacyTouches: string[]; } }
window.tallyAuthorityCopyQa = api;
