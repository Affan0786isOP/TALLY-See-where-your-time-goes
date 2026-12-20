import { planProfileMutation, type ProfileState } from './profileModel';

type Size = { currentBytes: number; peakBytes: number };

// The selected profile replaces one IndexedDB row atomically. Measure its
// serialized contents as a proxy, including receipts and the embedded Undo.
// Browser-specific structured clone and transaction overhead remain unknown.
export function projectRestoreSize(current: ProfileState, incoming: ProfileState, nowMs: number): Size | null {
  try {
    const encoder = new TextEncoder();
    const bytes = (state: ProfileState) => encoder.encode(JSON.stringify(state)).byteLength;
    let index = 0;
    function token() {
      let id: string;
      do { id = String(index++).padStart(36, '0'); }
      while (current.receipts.some(receipt => receipt.token === id));
      return id;
    }
    const restore = planProfileMutation(current, {
      token: token(), expected: current.stamp, nowMs,
      command: { kind: 'restore', incoming, confirm: true },
    });
    if (restore.kind !== 'put' || !restore.next.undo) return null;
    const currentBytes = bytes(current);
    let peakBytes = Math.max(currentBytes, bytes(restore.next));
    for (const kind of ['undo-restore', 'discard-undo'] as const) {
      const result = planProfileMutation(restore.next, {
        token: token(), expected: restore.next.stamp, nowMs,
        command: { kind, id: restore.next.undo.id, confirm: true },
      });
      if (result.kind !== 'put') return null;
      peakBytes = Math.max(peakBytes, bytes(result.next));
    }
    return { currentBytes, peakBytes };
  } catch {
    return null;
  }
}

export function capacityAdvice(size: Size | null, estimate?: StorageEstimate) {
  const { usage, quota } = estimate ?? {};
  if (!size || usage === undefined || quota === undefined || !Number.isFinite(usage)
    || !Number.isFinite(quota) || usage < 0 || quota <= 0) return 'unknown';
  const growth = Math.max(0, size.peakBytes - size.currentBytes);
  return usage + growth >= quota * 0.8 ? 'warning' : 'below-threshold';
}
