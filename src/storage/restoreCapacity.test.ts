import { describe, expect, it } from 'vitest';
import { initialProfile, planProfileMutation, type ProfileState } from './profileModel';
import { capacityAdvice, projectRestoreSize } from './restoreCapacity';

const now = Date.UTC(2026, 11, 19, 10);
const bytes = (state: ProfileState) => Buffer.byteLength(JSON.stringify(state), 'utf8');

function profile(id: string, count: number, subject: string, topic: string) {
  const sessions = Array.from({ length: count }, (_, index) => {
    const createdAt = now - Math.floor(index / 20) * 86_400_000;
    return {
      id: '11111111-1111-4111-8111-' + String(index).padStart(12, '0'),
      studyDate: new Date(createdAt).toISOString().slice(0, 10),
      createdAt, subject, topic, minutes: 30, confidence: 4,
    };
  });
  const state = initialProfile(id, { ...initialProfile(id)!.data, sessions });
  if (!state) throw new Error('Invalid capacity fixture');
  return state;
}

describe('projectRestoreSize', () => {
  it('counts UTF-8 bytes of the current row including its previous Undo, without stacking old snapshots', () => {
    const current = profile('device', 100, '数学', '三角形');
    const incoming = initialProfile('portable')!;
    const first = planProfileMutation(current, {
      token: 'first-restore', expected: current.stamp, nowMs: now,
      command: { kind: 'restore', incoming, confirm: true },
    });
    if (first.kind !== 'put') throw new Error(first.reason);
    expect(first.next.undo?.previous.data.sessions).toHaveLength(100);
    const prior = bytes(first.next);
    expect(prior).toBeGreaterThan(JSON.stringify(first.next).length);
    expect(projectRestoreSize(first.next, incoming, now + 1)).toEqual({ currentBytes: prior, peakBytes: prior });
    expect(bytes(first.next)).toBe(prior);
  });

  it('projects 4,400 sessions with typical text and with heavily escaped fields', () => {
    const current = initialProfile('device')!;
    const typical = profile('portable', 4400, 'Geometry', 'Fictional triangle exercises');
    const escaped = profile('portable', 4400, '"'.repeat(60), '\\'.repeat(120));
    const normalSize = projectRestoreSize(current, typical, now);
    const escapedSize = projectRestoreSize(current, escaped, now);
    if (!normalSize || !escapedSize) throw new Error('Expected valid restore projections');
    expect(normalSize.currentBytes).toBe(bytes(current));
    expect(normalSize.peakBytes).toBeGreaterThan(bytes(typical));
    expect(escapedSize.peakBytes).toBeGreaterThan(normalSize.peakBytes);
    expect(escapedSize.peakBytes).toBeGreaterThan(bytes(escaped));
  });

  it('returns no estimate when the restore cannot be planned', () => {
    expect(projectRestoreSize(initialProfile('device')!, initialProfile('other-device')!, now)).toBeNull();
  });
});

describe('capacityAdvice', () => {
  const size = { currentBytes: 200, peakBytes: 500 };

  it('adds only row growth to origin usage and warns at exactly 80 percent', () => {
    expect(capacityAdvice(size, { quota: 1000, usage: 499 })).toBe('below-threshold');
    expect(capacityAdvice(size, { quota: 1000, usage: 500 })).toBe('warning');
    expect(capacityAdvice(size, { quota: 1000, usage: 501 })).toBe('warning');
    expect(capacityAdvice({ currentBytes: 500, peakBytes: 500 }, { quota: 1000, usage: 800 })).toBe('warning');
  });

  it('keeps unavailable or invalid measurements unknown', () => {
    expect(capacityAdvice(null, { quota: 1000, usage: 500 })).toBe('unknown');
    expect(capacityAdvice(size)).toBe('unknown');
    for (const estimate of [
      {}, { usage: 500 }, { quota: 1000 },
      { quota: 0, usage: 500 }, { quota: -1, usage: 500 }, { quota: Infinity, usage: 500 },
      { quota: 1000, usage: -1 }, { quota: 1000, usage: NaN },
    ]) expect(capacityAdvice(size, estimate)).toBe('unknown');
  });
});
