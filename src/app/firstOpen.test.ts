import { act, renderHook } from '@testing-library/react';
import { createLocalStorage } from '../storage/local';
import { useShell } from './state';

const now = new Date(2026, 0, 1, 0, 5);

function open(extra: Record<string, unknown> = {}) {
  localStorage.setItem('tally.data', JSON.stringify({
    schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'dark', exams: [], timer: null, ...extra,
  }));
  const store = createLocalStorage();
  const storage = {
    ...store,
    saveSessions: (sessions: ReturnType<typeof store.load>['sessions']) => store.save({ ...store.load(), sessions }),
    saveGoal: (goalMinutes: number) => store.save({ ...store.load(), goalMinutes }),
  };
  return renderHook(() => useShell(storage)).result;
}

describe('First-open storage integration', () => {
  beforeEach(() => vi.stubGlobal('isSecureContext', true));
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.removeItem('tally.data');
    localStorage.removeItem('tally.recovery');
  });

  it.each([{ exams: [{ subject: 'Chemistry' }] }, { timer: { paused: true } }, { goalMinutes: 480 }])(
    'SD2 refuses sample replacement with %o', extra => {
      const shell = open(extra);
      const before = localStorage.getItem('tally.data');
      expect(shell.current.sampleBlock).toBeTruthy();
      expect(shell.current.loadSample(now)).toBe(false);
      expect(localStorage.getItem('tally.data')).toBe(before);
    },
  );

  it('explains why samples cannot be loaded on an insecure page', () => {
    vi.stubGlobal('isSecureContext', false);
    const shell = open();
    expect(shell.current.sampleBlock).toMatch(/secure browser connection/i);
    expect(shell.current.loadSample(now)).toBe(false);
    expect(shell.current.sessions).toEqual([]);
  });

  it('uses local dates across New Year and guards two clicks before a render', () => {
    const shell = open();
    const load = shell.current.loadSample;
    act(() => {
      expect(load(now)).toBe(true);
      expect(load(now)).toBe(false);
    });
    expect(shell.current.sessions.map(s => s.studyDate)).toEqual(['2026-01-01', '2025-12-31', '2025-12-29']);
    expect(shell.current.pref).toBe('dark');
    expect(shell.current.sampleBlock).toBeTruthy();
    act(() => { expect(shell.current.clearData()).toBe('success'); });
    expect(shell.current.sessions).toEqual([]);
    expect(shell.current.pref).toBe('system');
    expect(shell.current.sampleBlock).toBeNull();
  });

  it('keeps newer data from a different tab and blocks further sample attempts', () => {
    const shell = open();
    localStorage.setItem('tally.data', 'newer data');
    act(() => { expect(shell.current.clearData()).toBe('failed'); });
    expect(localStorage.getItem('tally.data')).toBe('newer data');
    expect(shell.current.sampleBlock).toBeTruthy();
    expect(shell.current.notices.join(' ')).toMatch(/reload/i);
  });
});
