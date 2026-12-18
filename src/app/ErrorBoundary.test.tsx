// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

const PRIMARY = '{"schemaVersion":1,"sessions":[{"id":"a"}],"goalMinutes":600,"theme":"dark","exams":[],"timer":null}';
const BACKUP = '{"sessions":';

function Boom(): never {
  throw new Error('render failure');
}

describe('ErrorBoundary (ERR-01)', () => {
  beforeEach(() => {
    localStorage.setItem('tally.data', PRIMARY);
    localStorage.setItem('tally.recovery', BACKUP);
    // React logs caught render errors; keep this isolated test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows an accessible recovery screen with Reload and mutates no storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    const clear = vi.spyOn(Storage.prototype, 'clear');
    const reload = vi.fn();

    render(
      <ErrorBoundary onReload={reload}>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledTimes(1);

    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(localStorage.getItem('tally.data')).toBe(PRIMARY);
    expect(localStorage.getItem('tally.recovery')).toBe(BACKUP);
  });

  it('does not retry the failed subtree automatically', () => {
    let renders = 0;
    function Counting(): never {
      renders += 1;
      throw new Error('again');
    }
    render(
      <ErrorBoundary>
        <Counting />
      </ErrorBoundary>,
    );
    const afterFirstFailure = renders;
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(renders).toBe(afterFirstFailure);
  });

  it('renders children untouched when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>fine</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('fine')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
