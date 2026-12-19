import { MAX_TALLY_BACKUP_BYTES, preflightBackupEnvelope } from './backupEnvelope';
import { projectCurrentBackupPrimary } from './backupPrimary';
import { toDateKey } from './calendar';

type Anchor = Readonly<{ profile: string; revision: string }>;
type Source =
  | Readonly<{ kind: 'atomic-authoritative'; anchor: Anchor }>
  | Readonly<{ kind: 'sealed-immutable'; anchor: Anchor; id: string; seal: string; selectedRequest: string }>
  | Readonly<{ kind: 'independent-reads' }>;
type Component = Readonly<{ anchor: Anchor; witness: string; value: unknown }>;
type Timer = 'idle' | 'running' | 'paused';

/**
 * A provider must earn these attestations. Synchronized-looking localStorage
 * and IDB reads, or an IDB inventory result, must not be wrapped as either
 * settled source. No released Tally storage adapter supplies this yet.
 */
export type PortableBackupObservation = Readonly<{
  source: Source;
  gate: 'settled' | 'pending' | 'unknown' | 'unsupported';
  primary?: Component;
  focus?: Component;
  timer: Timer | 'unknown';
}>;

type Primary = Extract<ReturnType<typeof projectCurrentBackupPrimary>, { kind: 'current-primary-candidate' }>;
type EmptyFocus = Readonly<{ schemaVersion: 1; settings: null; presets: readonly []; pendingReviews: readonly [] }>;
type Metadata = { appVersion: string; exportedAt: string };
type Payload = Metadata & {
  format: 'tally-backup'; formatVersion: 1; data: { schemaVersion: 1 } & Primary['data']; focus: EmptyFocus;
};
type Refusal = 'independent-reads' | 'pending' | 'unknown' | 'unsupported' | 'unverified' | 'source-changed'
  | 'payload-changed' | 'invalid-primary' | 'unsupported-focus' | 'invalid-metadata' | 'too-large';
type Export = { kind: 'blocked'; reason: Refusal } | {
  kind: 'ready';
  filename: string;
  text: string;
  mime: 'application/json;charset=utf-8';
  excludedTimer: 'running' | 'paused' | null;
};

const portableEmptyFocus: EmptyFocus = { schemaVersion: 1, settings: null, presets: [], pendingReviews: [] };
const own = (value: object, key: PropertyKey) => Object.hasOwn(value, key);
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameAnchor = (a: Anchor, b: Anchor) => a.profile === b.profile && a.revision === b.revision;
const hasText = (s: string) => s.trim().length > 0;
const empty = (x: unknown) => Array.isArray(x) && x.length === 0 && Reflect.ownKeys(x).length === 1;

// Normal pending reviews and settings/presets are still not wire-validated.
// The exact empty case is deliberately the only accepted nested candidate.
// Do not default omitted/unknown/invalid/nonempty state to this candidate.
function isEmptyFocus(value: unknown): boolean {
  return isRecord(value) && Reflect.ownKeys(value).length === 4
    && ['schemaVersion', 'settings', 'presets', 'pendingReviews'].every(key => own(value, key))
    && value.schemaVersion === 1 && value.settings === null && empty(value.presets) && empty(value.pendingReviews);
}

function primaryCandidate(value: unknown): Primary | null {
  // Do not project across a present writer floor or operation, even if the
  // caller incorrectly marked that source settled. No inferred migrations.
  if (!isRecord(value) || ['minWriter', 'pendingImport', 'pendingUndo', 'resetPending'].some(key => own(value, key))) return null;
  const candidate = projectCurrentBackupPrimary(value);
  return candidate.kind === 'current-primary-candidate' ? candidate : null;
}

function metadata(appVersion: unknown, exportedAt: unknown): Metadata | null {
  if (typeof appVersion !== 'string' || appVersion.length > 100
    || !/^\d+\.\d+\.\d+(?:[-+][a-z0-9.+-]+)?$/i.test(appVersion)
    || typeof exportedAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(exportedAt)) return null;
  const date = new Date(exportedAt);
  return Number.isFinite(date.getTime()) && date.toISOString() === exportedAt ? { appVersion, exportedAt } : null;
}

function payload(meta: Metadata, primary: Primary): Payload {
  return {
    format: 'tally-backup', formatVersion: 1, ...meta, data: { schemaVersion: primary.schemaVersion, ...primary.data },
    focus: { ...portableEmptyFocus, presets: [], pendingReviews: [] },
  };
}

/** Bounded current-wire candidate inspection only, never permission to restore. */
export function inspectPortableBackup(bytes: Uint8Array) {
  const framed = preflightBackupEnvelope(bytes);
  if (framed.kind !== 'candidate') return { kind: 'blocked', reason: framed.kind } as const;
  const { appVersion, exportedAt, data, focus } = framed.envelope;
  const meta = metadata(appVersion, exportedAt);
  if (!meta) return { kind: 'blocked', reason: 'invalid-metadata' } as const;
  const primary = primaryCandidate(data);
  if (!primary) return { kind: 'blocked', reason: 'invalid-primary' } as const;
  if (!isEmptyFocus(focus)) return { kind: 'blocked', reason: 'unsupported-focus' } as const;
  return { kind: 'empty-focus-candidate', envelope: payload(meta, primary) } as const;
}

function ineligible({ source, gate, primary, focus, timer }: PortableBackupObservation): Refusal | null {
  if (source.kind === 'independent-reads') return 'independent-reads';
  if (gate !== 'settled') return gate;
  const { anchor } = source;
  if (!hasText(anchor.profile) || !hasText(anchor.revision) || timer === 'unknown') return 'unverified';
  if (source.kind === 'sealed-immutable' && (![source.id, source.seal, source.selectedRequest].every(hasText))) return 'unverified';
  if (!primary || !focus || !hasText(primary.witness) || !hasText(focus.witness)
    || !sameAnchor(anchor, primary.anchor) || !sameAnchor(anchor, focus.anchor)) return 'unverified';
  return null;
}

function sameSource(before: Source, after: Source): boolean {
  if (before.kind === 'independent-reads' || after.kind === 'independent-reads' || !sameAnchor(before.anchor, after.anchor)) return false;
  if (before.kind === 'atomic-authoritative') return after.kind === 'atomic-authoritative';
  return after.kind === 'sealed-immutable' && before.id === after.id && before.seal === after.seal
    && before.selectedRequest === after.selectedRequest;
}

/** Prepare bytes only after a fresh, complete provider observation matches the summary. */
export function preparePortableBackup(
  shown: PortableBackupObservation, checked: PortableBackupObservation, when: Date, appVersion: string,
): Export {
  const refusal = ineligible(shown) ?? ineligible(checked);
  if (refusal) return { kind: 'blocked', reason: refusal };
  if (!sameSource(shown.source, checked.source)) return { kind: 'blocked', reason: 'source-changed' };
  if (shown.primary?.witness !== checked.primary?.witness || shown.focus?.witness !== checked.focus?.witness
    || shown.timer !== checked.timer) return { kind: 'blocked', reason: 'payload-changed' };
  if (!Number.isFinite(when.getTime()) || when.getFullYear() < 1000 || when.getFullYear() > 9999) {
    return { kind: 'blocked', reason: 'invalid-metadata' };
  }
  const meta = metadata(appVersion, when.toISOString());
  if (!meta) return { kind: 'blocked', reason: 'invalid-metadata' };
  const primary = primaryCandidate(checked.primary?.value);
  const original = primaryCandidate(shown.primary?.value);
  if (!primary || !original) return { kind: 'blocked', reason: 'invalid-primary' };
  if (!isEmptyFocus(shown.focus?.value) || !isEmptyFocus(checked.focus?.value)) {
    return { kind: 'blocked', reason: 'unsupported-focus' };
  }
  const text = JSON.stringify(payload(meta, primary));
  if (text !== JSON.stringify(payload(meta, original))) return { kind: 'blocked', reason: 'payload-changed' };
  if (new TextEncoder().encode(text).byteLength > MAX_TALLY_BACKUP_BYTES) return { kind: 'blocked', reason: 'too-large' };

  const clock = [when.getHours(), when.getMinutes(), when.getSeconds()].map(n => String(n).padStart(2, '0')).join('');
  const excludedTimer = checked.timer === 'running' || checked.timer === 'paused' ? checked.timer : null;
  return { kind: 'ready', filename: `tally-backup-${toDateKey(when)}-${clock}.json`, text,
    mime: 'application/json;charset=utf-8', excludedTimer };
}
