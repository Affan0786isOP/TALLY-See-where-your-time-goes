import { createAuthorityTransaction, type AuthorityResult } from './authorityTransaction';
import { profileDatabaseName } from './profileDatabase';
import { initialProfile, isProfileState, type ProfileState } from './profileModel';
import type { AuthorityData } from './studyAuthorityModel';

// A staged row is deliberately unreadable to every ordinary profile reader
// and writer, including older builds. Only copy verification can promote it.
type Pending = { pendingCopy: ProfileState };
type Row = Pending | ProfileState;
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function validRow(row: unknown): row is Row {
  if (isProfileState(row)) return true;
  if (!row || typeof row !== 'object' || Reflect.ownKeys(row).length !== 1 || !('pendingCopy' in row)) return false;
  const state = row.pendingCopy;
  return isProfileState(state) && equal(state, initialProfile(state.stamp.profile, state.data));
}

export function createCopyCandidate(factory: IDBFactory | undefined, resume?: ProfileState) {
  const transact = createAuthorityTransaction(factory, profileDatabaseName, validRow);
  let staged: ProfileState | undefined;

  async function inspect() {
    return transact<Row>('readonly', row => ({
      result: row ? { status: 'committed', value: row } : { status: 'uninitialized' },
    }));
  }

  async function read(): Promise<AuthorityResult<ProfileState>> {
    const result = await inspect();
    if (result.status !== 'committed') return result;
    if (!('pendingCopy' in result.value)) return { status: 'committed', value: result.value };
    const candidate = result.value.pendingCopy;
    if (staged && equal(candidate, staged)) return { status: 'committed', value: candidate };
    // Only this exact unfinished copy may be re-reviewed. Never overwrite it.
    if (!staged && resume && equal(candidate, resume)) return { status: 'uninitialized' };
    return { status: 'invalid-state' };
  }

  async function initialize(id: string, data: AuthorityData): Promise<AuthorityResult<ProfileState>> {
    const state = initialProfile(id, data);
    if (!state || (resume && !equal(state, resume))) return { status: 'invalid-state' };
    const result = await transact<ProfileState>(resume ? 'readonly' : 'initialize', row => {
      if (resume ? !equal(row, { pendingCopy: resume }) : row !== null) {
        return { result: { status: 'blocked', reason: 'already-initialized' } };
      }
      return { ...(resume ? {} : { next: { pendingCopy: state } }), result: { status: 'committed', value: state } };
    });
    if (result.status === 'committed') staged = state;
    return result;
  }

  async function seal(unchanged: () => boolean): Promise<'verified' | 'blocked' | 'uncertain'> {
    const expected = staged;
    if (!expected) return 'blocked';
    const result = await transact<boolean>('readwrite', row => {
      if (!equal(row, { pendingCopy: expected }) || !unchanged()) {
        return { result: { status: 'blocked', reason: 'stale' } };
      }
      return { next: expected, result: { status: 'committed', value: true } };
    });
    if (result.status !== 'committed' && result.status !== 'uncertain') return 'blocked';
    const check = await inspect();
    return check.status === 'committed' && equal(check.value, expected) ? 'verified' : 'uncertain';
  }

  return { inspect, read, initialize, seal };
}
