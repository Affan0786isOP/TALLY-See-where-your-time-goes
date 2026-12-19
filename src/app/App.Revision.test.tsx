import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleS } from '../../tests/fixtures/history';
import { App } from './App';
import type { ShellStorage } from './state';

const now = () => new Date('2026-12-16T12:00:00+05:30');
const cta = () => screen.queryByRole('button', { name: 'Log study for Science' });
type Snapshot = ReturnType<ShellStorage['load']>;

function fixture(options: Partial<Snapshot> = {}) {
  return {
    load: vi.fn(() => ({ sessions: sampleS, theme: 'system' as const, goalMinutes: 600, notice: null, writable: true, ...options })),
    verifyCsvSnapshot: () => false,
    saveTheme: vi.fn(() => true),
    saveGoal: vi.fn(() => true),
    saveSessions: vi.fn(() => true),
  } satisfies ShellStorage;
}

describe('revision logging affordance', () => {
  beforeEach(() => {
    vi.stubGlobal('isSecureContext', true);
    location.hash = '#/dashboard';
  });
  afterEach(() => {
    location.hash = '';
    vi.unstubAllGlobals();
  });

  it('uses writable study availability, not the independent CSV guard', () => {
    const storage = fixture();
    render(<App storage={storage} now={now} />);
    expect(cta()).toBeVisible();
    // useShell initializes and adopts its cached snapshot; the CTA adds no read.
    expect(storage.load).toHaveBeenCalledTimes(2);
    expect(storage.saveSessions).not.toHaveBeenCalled();
  });

  it.each([{ writable: false }, { loadFailed: true }])('keeps the overdue reminder but omits the action if %j', options => {
    render(<App storage={fixture(options)} now={now} />);
    expect(screen.getByRole('region', { name: 'Time to revise' })).toHaveTextContent(/Science for 3 days/);
    expect(cta()).not.toBeInTheDocument();
  });

  it('omits the action when a new session cannot be created in an insecure context', () => {
    vi.stubGlobal('isSecureContext', false);
    render(<App storage={fixture()} now={now} />);
    expect(cta()).not.toBeInTheDocument();
  });
});
