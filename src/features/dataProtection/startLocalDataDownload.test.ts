import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { startLocalDataDownload } from './startLocalDataDownload';

const draft = { filename: 'tally-rescue-primary-2026-12-19-103045.txt', text: 'ō \r\n🧪', mime: 'text/plain;charset=utf-8' } as const;
const create = vi.fn<(blob: Blob) => string>(() => 'blob:https://example.test/test-only');
const revoke = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  create.mockClear();
  revoke.mockClear();
});

describe('local-only data download', () => {
  test('requests one fixed-name click, removes the element, and revokes a little later', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe(draft.filename);
      expect(this.href).toBe('blob:https://example.test/test-only');
      expect(this.hidden).toBe(true);
      expect(this.isConnected).toBe(true);
    });
    expect(startLocalDataDownload(draft)).toBe('started');
    expect(click).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      type: draft.mime, size: new TextEncoder().encode(draft.text).byteLength,
    });
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:https://example.test/test-only');
  });

  test('does not claim success after a blocked Blob URL or rejected click', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => { throw Error('blocked'); });
    create.mockImplementationOnce(() => { throw Error('unavailable'); });
    expect(startLocalDataDownload(draft)).toBe('failed');
    expect(click).not.toHaveBeenCalled();
    expect(startLocalDataDownload(draft)).toBe('failed');
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    vi.advanceTimersByTime(30_000);
    expect(revoke).toHaveBeenCalledTimes(1);
  });
});
