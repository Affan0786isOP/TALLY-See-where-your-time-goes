import { createAuthorityTransaction } from './authorityTransaction';
import { profileDatabaseName } from './profileDatabase';
import { selectionKey } from './profileSelection';
import { isAuthorityStamp, isOperationId } from './studyAuthorityModel';

// Rescue text is an inspection of a damaged record. Never use it as an
// authority, a restore input or a reason to repair the stored record.
export function profileRescueText(value: unknown, id: string): string | null {
  if (!isOperationId(id) || !value || typeof value !== 'object' || !('version' in value)
    || value.version !== 2 || !('stamp' in value) || !value.stamp || typeof value.stamp !== 'object'
    || !('profile' in value.stamp) || value.stamp.profile !== id) return null;
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(value, (_, item: unknown) => {
      if (item === null || typeof item === 'boolean' || typeof item === 'string'
        || (Number.isFinite(item) && !Object.is(item, -0))) return item;
      // A committed row shares its stamp with the receipt, and consecutive
      // receipts share their boundary. Only these flat values can repeat.
      if (typeof item !== 'object' || (seen.has(item) && !isAuthorityStamp(item))) {
        throw Error('Not a JSON tree');
      }
      seen.add(item);
      if (Array.isArray(item)) {
        const keys = Object.keys(item);
        if (keys.length !== item.length || keys.some((key, i) => key !== String(i))) throw Error('Sparse array');
      } else if (Object.getPrototypeOf(item) !== Object.prototype) throw Error('Unknown object');
      // Reject types such as Date before JSON.stringify applies toJSON.
      if (Object.values(item).some(child => child && typeof child === 'object' && 'toJSON' in child)) {
        throw Error('Custom serialization');
      }
      return item;
    });
  } catch { return null; }
}

export async function readProfileRescue(id: string): Promise<string | null> {
  try {
    if (localStorage.getItem(selectionKey) !== id) return null;
    // The standard reader verifies store layout, key count and transaction
    // completion. Restrict the relaxed decoder to this read-only operation.
    const inspect = createAuthorityTransaction(indexedDB, profileDatabaseName,
      (value): value is object => !!value && typeof value === 'object');
    const result = await inspect<string | null>('readonly', current => ({
      result: { status: 'committed', value: profileRescueText(current, id) },
    }));
    return result.status === 'committed' && localStorage.getItem(selectionKey) === id ? result.value : null;
  } catch { return null; }
}
