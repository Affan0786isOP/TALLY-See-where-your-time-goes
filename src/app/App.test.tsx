import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import type { ShellStorage } from './state';

type ShellLoad = { theme: 'system' | 'light' | 'dark'; notice: string | null };
const storage = (overrides: Partial<Omit<ShellStorage, 'load'>> & { load?: () => ShellLoad } = {}): ShellStorage => {
  const { load = (): ShellLoad => ({ theme: 'system', notice: null }), ...rest } = overrides;
  return {
    load: () => ({ sessions: [], goalMinutes: 600, ...load() }),
    saveTheme: () => true,
    saveSessions: () => true,
    ...rest,
  };
};

describe('App shell', () => {
  afterEach(() => {
    location.hash = '';
  });

  it('shows the route for the hash and falls back to Dashboard', () => {
    location.hash = '#/history';
    const { unmount } = render(<App storage={storage()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument();
    unmount();
    location.hash = '#/unknown';
    render(<App storage={storage()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('applies the saved theme and saves a toggle through the storage seam', async () => {
    const saveTheme = vi.fn(() => true);
    render(<App storage={storage({ load: () => ({ theme: 'dark', notice: null }), saveTheme })} />);
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(saveTheme).toHaveBeenCalledWith('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('keeps the choice in memory and explains when saving fails', async () => {
    render(<App storage={storage({ saveTheme: () => false })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('status')).toHaveTextContent('could not be saved');
  });

  it('shows a new conflict notice when the stored data changes before saving', async () => {
    let notice: string | null = null;
    render(<App storage={storage({
      load: () => ({ theme: 'system', notice }),
      saveTheme: () => {
        notice = 'Saved data changed. Reload to review it before trying again.';
        return false;
      },
    })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved data changed. Reload');
  });

  it('shows a startup storage notice', () => {
    render(<App storage={storage({ load: () => ({ theme: 'system', notice: 'Saved data could not be read.' }) })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved data could not be read.');
  });
});
