import {
  confirmsAuthorityMutation, createAuthorityState, findAuthorityReceipt, isAuthorityState, planAuthorityMutation,
  type AuthorityData, type AuthorityProof, type AuthorityReceipt, type AuthorityRequest, type AuthorityState,
} from './studyAuthorityModel';

import { createAuthorityTransaction, type AuthorityResult } from './authorityTransaction';
export type { AuthorityResult } from './authorityTransaction';

/** Synthetic QA only. No production callers, legacy keys, migration, or
 * cross-product reset. Browser-local candidates use a separate DB namespace. */
export function createStudyAuthorityDatabase(factory: IDBFactory | undefined, namespace: string, deadlineMs = 4000) {
  if (!/^[a-z0-9-]{1,40}$/.test(namespace)) throw new TypeError('Invalid QA namespace.');
  const name = `tally.qa.study-authority.${namespace}`;

  const transact = createAuthorityTransaction(factory, name, isAuthorityState, deadlineMs);

  function initialize(profile: string, initial?: AuthorityData): Promise<AuthorityResult<AuthorityState>> {
    let next: AuthorityState | null;
    try { next = createAuthorityState(profile, initial === undefined ? undefined : structuredClone(initial)); }
    catch { next = null; }
    if (!next) return Promise.resolve({ status: 'invalid-state' });
    const verified = next;
    return transact('initialize', current => current
      ? { result: { status: 'blocked', reason: 'already-initialized' } }
      : { next: verified, result: { status: 'committed', value: verified } });
  }

  function mutate(proposal: AuthorityRequest): Promise<AuthorityResult<AuthorityReceipt>> {
    let fixed: AuthorityRequest;
    try { fixed = structuredClone(proposal); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityReceipt>('readwrite', current => {
      if (!current) return { result: { status: 'uninitialized' } };
      const decision = planAuthorityMutation(current, fixed);
      if (decision.kind === 'blocked') return { result: { status: 'blocked', reason: decision.reason } };
      return { next: decision.next, result: { status: 'committed', value: decision.receipt } };
    });
  }

  function readReceipt(proof: AuthorityProof): Promise<AuthorityResult<AuthorityReceipt | null>> {
    let fixed: AuthorityProof;
    try { fixed = structuredClone(proof); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityReceipt | null>('readonly', current => ({
      result: current ? { status: 'committed', value: findAuthorityReceipt(current, fixed) } : { status: 'uninitialized' },
    }));
  }

  function verifyMutation(before: AuthorityState, proposal: AuthorityRequest): Promise<AuthorityResult<AuthorityState>> {
    let fixed: { before: AuthorityState; proposal: AuthorityRequest };
    try { fixed = structuredClone({ before, proposal }); }
    catch { return Promise.resolve({ status: 'blocked', reason: 'invalid-command' }); }
    return transact<AuthorityState>('readonly', current => ({
      result: current && confirmsAuthorityMutation(fixed.before, fixed.proposal, current)
        ? { status: 'committed', value: current } : { status: 'uncertain' },
    }));
  }

  return {
    read: () => transact<AuthorityState>('readonly', current => ({
      result: current ? { status: 'committed', value: current } : { status: 'uninitialized' },
    })),
    initialize, mutate, readReceipt, verifyMutation,
  };
}
