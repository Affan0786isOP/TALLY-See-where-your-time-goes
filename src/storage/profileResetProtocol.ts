import { sameAuthorityStamp, type AuthorityStamp } from './studyAuthorityModel';

/** Proof model only. Not imported by the App, not a recovery worker, and not a
 * protocol old clients already follow. All writers must honor the durable gate;
 * advancing a coordinator revision is not itself a lock across stores. */
export const resetTargets = ['study', 'focus', 'recovery', 'undo'] as const;
export type ResetTarget = (typeof resetTargets)[number];

export type ResetStoreVersion = {
  profile: string;
  epoch: number;
  stamp: string;
  contents: 'empty' | 'contains-data';
  resetToken: string | null;
};

export type ResetStoreVersions = Record<ResetTarget, ResetStoreVersion>;
export type StoreObservation =
  | { kind: 'verified'; version: ResetStoreVersion }
  | { kind: 'unavailable' | 'unknown' };
export type ResetObservations = Record<ResetTarget, StoreObservation>;

type ResetReceipt = { token: string; stamp: AuthorityStamp };
type Ready = { version: 1; phase: 'ready'; stamp: AuthorityStamp; lastReset: ResetReceipt | null };
type Pending = {
  version: 1;
  phase: 'pending';
  before: AuthorityStamp;
  after: AuthorityStamp;
  token: string;
  preimages: ResetStoreVersions;
};
export type ProfileResetMarker = Ready | Pending;

const opaque = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,96}$/.test(value);
const index = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function exact(v: unknown, fields: readonly string[]): v is Record<string, unknown> {
  return record(v) && Reflect.ownKeys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
}
function isStamp(v: unknown): v is AuthorityStamp {
  return exact(v, ['profile', 'epoch', 'revision']) && opaque(v.profile) && index(v.epoch) && index(v.revision);
}
function isStoreVersion(v: unknown): v is ResetStoreVersion {
  return exact(v, ['profile', 'epoch', 'stamp', 'contents', 'resetToken']) && opaque(v.profile) && index(v.epoch)
    && opaque(v.stamp) && (v.contents === 'empty' || v.contents === 'contains-data')
    && (v.resetToken === null || (v.contents === 'empty' && opaque(v.resetToken) && v.resetToken === v.stamp));
}

function sameStore(a: ResetStoreVersion, b: ResetStoreVersion) {
  return a.profile === b.profile && a.epoch === b.epoch && a.stamp === b.stamp
    && a.contents === b.contents && a.resetToken === b.resetToken;
}
function inEpoch(store: ResetStoreVersion, stamp: AuthorityStamp) {
  return store.profile === stamp.profile && store.epoch === stamp.epoch;
}
function nextEpoch(before: AuthorityStamp): AuthorityStamp | null {
  return before.epoch < Number.MAX_SAFE_INTEGER
    ? { profile: before.profile, epoch: before.epoch + 1, revision: 0 } : null;
}

export function isProfileResetMarker(v: unknown): v is ProfileResetMarker {
  if (!record(v) || v.version !== 1) return false;
  if (v.phase === 'ready') {
    if (!exact(v, ['version', 'phase', 'stamp', 'lastReset']) || !isStamp(v.stamp)) return false;
    if (v.lastReset === null) return v.stamp.epoch === 0;
    const r = v.lastReset;
    return exact(r, ['token', 'stamp']) && opaque(r.token) && isStamp(r.stamp)
      && r.stamp.profile === v.stamp.profile && r.stamp.epoch > 0
      && r.stamp.epoch === v.stamp.epoch && r.stamp.revision === 0;
  }
  if (v.phase !== 'pending' || !exact(v, ['version', 'phase', 'before', 'after', 'token', 'preimages'])
    || !isStamp(v.before) || !isStamp(v.after) || !opaque(v.token)
    || !exact(v.preimages, resetTargets)) return false;
  const after = nextEpoch(v.before);
  if (!after || !sameAuthorityStamp(after, v.after)) return false;
  const { before, preimages } = v;
  return resetTargets.every(target => {
    const preimage = preimages[target];
    return isStoreVersion(preimage) && inEpoch(preimage, before);
  });
}

type Refusal = 'unknown-marker' | 'reset-pending' | 'stale-writer';
type Blocked = { kind: 'blocked'; reason: Refusal };
type WriteGate = { kind: 'eligible' } | Blocked;
/** Eligibility is a comparison input for an adapter, never a permit to
 * release its writer fence before its own commit. Unverified marker fails closed. */
export function gateProfileMutation(persistedMarker: unknown, expected: AuthorityStamp): WriteGate {
  if (!isProfileResetMarker(persistedMarker)) return { kind: 'blocked', reason: 'unknown-marker' };
  if (persistedMarker.phase === 'pending') return { kind: 'blocked', reason: 'reset-pending' };
  return isStamp(expected) && sameAuthorityStamp(persistedMarker.stamp, expected)
    ? { kind: 'eligible' } : { kind: 'blocked', reason: 'stale-writer' };
}

type EvidenceBlock = { kind: 'blocked'; reason: 'store-unknown' | 'store-changed'; target: ResetTarget };
type Start = { kind: 'persist-intent'; expected: Ready; next: Pending }
  | Blocked | EvidenceBlock | { kind: 'blocked'; reason: 'invalid-confirmation' | 'exhausted' };

function verified(e: StoreObservation): e is Extract<StoreObservation, { kind: 'verified' }> {
  return e.kind === 'verified' && isStoreVersion(e.version);
}

/** Persist the returned marker by compare-and-set under the same writer fence
 * used by other operations. This function cannot start or queue a clear. */
export function planProfileReset(
  persistedMarker: unknown,
  request: { token: string; expected: AuthorityStamp; reviewed: ResetStoreVersions; confirmation: 'clear-entire-profile' },
  observations: ResetObservations,
): Start {
  if (!isProfileResetMarker(persistedMarker)) return { kind: 'blocked', reason: 'unknown-marker' };
  if (persistedMarker.phase === 'pending') return { kind: 'blocked', reason: 'reset-pending' };
  const gate = gateProfileMutation(persistedMarker, request.expected);
  if (gate.kind === 'blocked') return gate;
  if (request.confirmation !== 'clear-entire-profile' || !opaque(request.token)
    || persistedMarker.lastReset?.token === request.token) return { kind: 'blocked', reason: 'invalid-confirmation' };
  const after = nextEpoch(persistedMarker.stamp);
  if (!after) return { kind: 'blocked', reason: 'exhausted' };
  const preimages = {} as ResetStoreVersions;
  for (const target of resetTargets) {
    const e = observations[target];
    if (!verified(e)) return { kind: 'blocked', reason: 'store-unknown', target };
    const reviewed = request.reviewed[target];
    if (!isStoreVersion(reviewed) || !inEpoch(e.version, persistedMarker.stamp) || !sameStore(reviewed, e.version)) {
      return { kind: 'blocked', reason: 'store-changed', target };
    }
    preimages[target] = { ...e.version };
  }
  return {
    kind: 'persist-intent', expected: persistedMarker,
    next: { version: 1, phase: 'pending', before: { ...persistedMarker.stamp }, after, token: request.token, preimages },
  };
}

type Clear = {
  kind: 'clear-store';
  token: string;
  target: ResetTarget;
  before: AuthorityStamp;
  after: AuthorityStamp;
  expected: ResetStoreVersion;
  cleared: ResetStoreVersion;
  proven: readonly ResetTarget[];
};
type Finish = { kind: 'persist-final'; expected: Pending; next: Ready; proven: readonly ResetTarget[] };
type Waiting = (EvidenceBlock | { kind: 'blocked'; reason: 'unknown-marker' | 'not-pending' }) & { proven: readonly ResetTarget[] };

function clearedVersion(marker: Pending): ResetStoreVersion {
  return { profile: marker.after.profile, epoch: marker.after.epoch, stamp: marker.token, contents: 'empty', resetToken: marker.token };
}

/** After restart, use only a durably read marker, fresh versions, and matching
 * empty store+receipt observations. A proved clear needs no retry; proving an
 * unchanged preimage lets the confirmed intent continue. Any conflicting or
 * unknown store pauses the entire pending operation, even if another store was
 * already cleared. Nothing here emits successful completion. */
export function assessProfileReset(persistedMarker: unknown, observations: ResetObservations): Clear | Finish | Waiting {
  const proven: ResetTarget[] = [];
  if (!isProfileResetMarker(persistedMarker)) return { kind: 'blocked', reason: 'unknown-marker', proven };
  if (persistedMarker.phase !== 'pending') return { kind: 'blocked', reason: 'not-pending', proven };
  const cleared = clearedVersion(persistedMarker);
  let waiting: EvidenceBlock | undefined;
  let firstPreimage: ResetTarget | undefined;
  for (const target of resetTargets) {
    const e = observations[target];
    if (!verified(e)) waiting ??= { kind: 'blocked', reason: 'store-unknown', target };
    else if (sameStore(e.version, cleared)) proven.push(target);
    else if (sameStore(e.version, persistedMarker.preimages[target])) firstPreimage ??= target;
    else waiting ??= { kind: 'blocked', reason: 'store-changed', target };
  }
  if (waiting) return { ...waiting, proven };
  if (firstPreimage) {
    return {
      kind: 'clear-store', target: firstPreimage, token: persistedMarker.token,
      before: persistedMarker.before, after: persistedMarker.after,
      expected: persistedMarker.preimages[firstPreimage], cleared, proven,
    };
  }
  return {
    kind: 'persist-final', expected: persistedMarker, proven,
    next: { version: 1, phase: 'ready', stamp: persistedMarker.after,
      lastReset: { token: persistedMarker.token, stamp: persistedMarker.after } },
  };
}

/** Store-side CAS comparator. Re-read the durable gate under the same fence,
 * then compare and replace business bytes and certify emptiness in an atomic
 * store transaction. Receipt and deletion must be one commit. */
export function canApplyResetClear(persistedMarker: unknown, action: Clear, current: StoreObservation): boolean {
  return isProfileResetMarker(persistedMarker) && persistedMarker.phase === 'pending'
    && resetTargets.includes(action.target) && persistedMarker.token === action.token
    && sameAuthorityStamp(persistedMarker.before, action.before)
    && sameAuthorityStamp(persistedMarker.after, action.after)
    && sameStore(persistedMarker.preimages[action.target], action.expected)
    && sameStore(clearedVersion(persistedMarker), action.cleared)
    && verified(current) && sameStore(current.version, action.expected);
}

/** Historical completion readback, not a claim the profile is still empty. */
export function readResetConfirmation(persistedMarker: unknown, proof: ResetReceipt): boolean {
  return isProfileResetMarker(persistedMarker) && persistedMarker.phase === 'ready'
    && persistedMarker.lastReset !== null && persistedMarker.lastReset.token === proof.token
    && sameAuthorityStamp(persistedMarker.lastReset.stamp, proof.stamp);
}
