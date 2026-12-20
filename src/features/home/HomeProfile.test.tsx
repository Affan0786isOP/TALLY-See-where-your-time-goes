import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ShellStorage } from '../../app/state';
import type { ThemePref } from '../../app/theme';
import { Home } from './Home';

function deferred() {
  let resolve!: (saved: boolean) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<boolean>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function makeProfileStorage(
  initialTheme: ThemePref,
  saveProfileTheme: (theme: ThemePref) => Promise<boolean>,
): ShellStorage & {
  readProfileTheme: ReturnType<typeof vi.fn<() => ThemePref>>;
  saveProfileTheme: ReturnType<typeof vi.fn<(theme: ThemePref) => Promise<boolean>>>;
  savePublicTheme: ReturnType<typeof vi.fn<(theme: ThemePref) => boolean>>;
  saveTheme: ReturnType<typeof vi.fn<(theme: ThemePref) => boolean>>;
} {
  return {
    load: vi.fn(() => ({ theme: 'system' as const, notice: null, sessions: [], goalMinutes: 600 })),
    savePublicTheme: vi.fn(() => true),
    saveTheme: vi.fn(() => true),
    saveSessions: vi.fn(() => true),
    saveGoal: vi.fn(() => true),
    readProfileTheme: vi.fn(() => initialTheme),
    saveProfileTheme: vi.fn(saveProfileTheme),
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('reads profile theme without touching localStorage and shows a temporary warning on async refusal without legacy writes', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  localStorage.setItem('tally.data', JSON.stringify({ schemaVersion: 1, theme: 'dark', goalMinutes: 600, sessions: [] }));
  const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
  const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
  const op = deferred();
  const storage = makeProfileStorage('light', () => op.promise);

  render(<Home route="home" storage={storage} />);

  expect(storage.readProfileTheme).toHaveBeenCalledTimes(1);
  expect(getItemSpy).not.toHaveBeenCalled();

  const toggle = screen.getByRole('button', { name: 'Switch to dark theme' });
  fireEvent.click(toggle);

  expect(storage.saveProfileTheme).toHaveBeenCalledWith('dark');
  expect(storage.savePublicTheme).not.toHaveBeenCalled();
  expect(storage.saveTheme).not.toHaveBeenCalled();
  expect(setItemSpy).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  expect(screen.queryByRole('status')).toBeNull();

  await act(async () => {
    op.resolve(false);
  });

  expect(screen.getByRole('status')).toHaveTextContent('Tally could not verify your theme change. Reload to check the saved theme.');
  expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  expect(storage.savePublicTheme).not.toHaveBeenCalled();
  expect(storage.saveTheme).not.toHaveBeenCalled();
  expect(setItemSpy).not.toHaveBeenCalled();
});

it('ignores stale async responses and resolves safely after unmount', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const first = deferred();
  const second = deferred();
  const storage = makeProfileStorage('light', vi.fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise));

  const view = render(<Home route="home" storage={storage} />);

  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
  fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));

  await act(async () => {
    second.resolve(true);
  });
  expect(screen.queryByRole('status')).toBeNull();

  await act(async () => {
    first.resolve(false);
  });
  expect(screen.queryByRole('status')).toBeNull();

  const third = deferred();
  storage.saveProfileTheme.mockReturnValueOnce(third.promise);
  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
  view.unmount();

  await act(async () => {
    third.resolve(false);
  });
});
