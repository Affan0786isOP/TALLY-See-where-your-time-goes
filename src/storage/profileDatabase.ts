import { createAuthorityTransaction, type AuthorityResult } from './authorityTransaction';
import { initialProfile, isProfileState, planProfileMutation, type ProfileRequest, type ProfileState } from './profileModel';
import type { AuthorityData } from './studyAuthorityModel';

export const profileDatabaseName = 'tally.profile.v2';

/** One transaction touches the entire profile. The legacy source is never opened
 * here. Only the explicit copy flow may supply initial Study records. */
export function createProfileDatabase(factory: IDBFactory | undefined, deadlineMs = 4000) {
  const transact = createAuthorityTransaction(factory, profileDatabaseName, isProfileState, deadlineMs);

  function read() {
    return transact<ProfileState>('readonly', current => ({
      result: current ? { status: 'committed', value: current } : { status: 'uninitialized' },
    }));
  }

  async function initialize(profile: string, data?: AuthorityData): Promise<AuthorityResult<ProfileState>> {
    let initial: ProfileState | null;
    try { initial = initialProfile(profile, structuredClone(data)); }
    catch { return { status: 'invalid-state' }; }
    if (!initial) return { status: 'invalid-state' };
    const next = initial;
    const result = await transact<ProfileState>('initialize', current => current
      ? { result: { status: 'blocked', reason: 'already-initialized' } }
      : { next, result: { status: 'committed', value: next } });
    if (result.status !== 'committed' && result.status !== 'uncertain') return result;
    return verify(next);
  }

  async function verify(expected: ProfileState): Promise<AuthorityResult<ProfileState>> {
    const observed = await read();
    // Both snapshots originate from the exact same structured clone. Refuse
    // any later state, including reordered rows, rather than replaying a write.
    if (observed.status !== 'committed' || JSON.stringify(observed.value) !== JSON.stringify(expected)) {
      return { status: 'uncertain' };
    }
    return observed;
  }

  async function mutate(proposal: ProfileRequest): Promise<AuthorityResult<ProfileState>> {
    let fixed: ProfileRequest;
    try { fixed = structuredClone(proposal); }
    catch { return { status: 'blocked', reason: 'invalid-command' }; }
    let expected: ProfileState | undefined;
    const result = await transact<ProfileState>('readwrite', current => {
      if (!current) return { result: { status: 'uninitialized' } };
      // Read the deadline inside the transaction. A queued Undo must not use
      // the time at which the button was pressed to bypass expiry.
      const decision = planProfileMutation(current, { ...fixed, nowMs: Date.now() });
      if (decision.kind === 'blocked') return { result: { status: 'blocked', reason: decision.reason } };
      expected = decision.next;
      return { next: expected, result: { status: 'committed', value: expected } };
    });
    if (!expected || (result.status !== 'committed' && result.status !== 'uncertain')) return result;
    return verify(expected);
  }

  return { read, initialize, mutate };
}
