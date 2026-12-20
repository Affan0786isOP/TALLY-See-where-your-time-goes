import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readProfileRescue } from '../../storage/profileRescue';
import { ProfileRescue } from './ProfileRescue';
import { startLocalDataDownload } from './startLocalDataDownload';

vi.mock('../../storage/profileRescue', () => ({
  readProfileRescue: vi.fn(),
}));

vi.mock('./startLocalDataDownload', () => ({
  startLocalDataDownload: vi.fn(),
}));

const mockedReadProfileRescue = vi.mocked(readProfileRescue);
const mockedStartLocalDataDownload = vi.mocked(startLocalDataDownload);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('ProfileRescue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not read or download on mount and requires explicit check and download consent', async () => {
    const user = userEvent.setup();
    mockedReadProfileRescue.mockResolvedValue('{"profile":"p1","timer":"25:00"}');
    mockedStartLocalDataDownload.mockReturnValue('started');

    render(<ProfileRescue id="profile-1" />);

    expect(screen.getByRole('region', { name: 'Save a rescue copy' })).toBeInTheDocument();
    expect(mockedReadProfileRescue).not.toHaveBeenCalled();
    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));

    expect(mockedReadProfileRescue).toHaveBeenCalledTimes(1);
    expect(mockedReadProfileRescue).toHaveBeenCalledWith('profile-1');
    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();

    const downloadButton = screen.getByRole('button', { name: 'Download rescue text' });
    expect(downloadButton).toBeVisible();
    expect(downloadButton).toHaveAccessibleDescription(
      /private text.*timer details.*not a portable backup.*cannot be restored/i,
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Rescue copy found/i);

    await user.click(downloadButton);

    expect(mockedReadProfileRescue).toHaveBeenCalledTimes(2);
    expect(mockedReadProfileRescue).toHaveBeenLastCalledWith('profile-1');
    expect(mockedStartLocalDataDownload).toHaveBeenCalledTimes(1);
    expect(mockedStartLocalDataDownload).toHaveBeenCalledWith({
      filename: 'tally-profile-rescue.txt',
      text: '{"profile":"p1","timer":"25:00"}',
      mime: 'text/plain;charset=utf-8',
    });
    expect(screen.getByRole('status')).toHaveTextContent('Rescue text download started.');
  });

  it('fails closed without downloading when the rescue source changes before download', async () => {
    const user = userEvent.setup();
    mockedReadProfileRescue
      .mockResolvedValueOnce('initial-rescue-text')
      .mockResolvedValueOnce('changed-rescue-text');

    render(<ProfileRescue id="profile-2" />);

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));
    await user.click(screen.getByRole('button', { name: 'Download rescue text' }));

    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/changed or is no longer available/i);
  });

  it('fails closed without downloading when the rescue source becomes null before download', async () => {
    const user = userEvent.setup();
    mockedReadProfileRescue
      .mockResolvedValueOnce('initial-rescue-text')
      .mockResolvedValueOnce(null);

    render(<ProfileRescue id="profile-2b" />);

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));
    await user.click(screen.getByRole('button', { name: 'Download rescue text' }));

    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/changed or is no longer available/i);
  });

  it('reports when no rescue copy is found', async () => {
    const user = userEvent.setup();
    mockedReadProfileRescue.mockResolvedValue(null);

    render(<ProfileRescue id="profile-empty" />);

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));

    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();
    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('No rescue copy found for this profile.');
  });

  it('reports download refusal or failure and handles read exceptions safely', async () => {
    const user = userEvent.setup();
    mockedReadProfileRescue.mockRejectedValueOnce(new Error('storage failure'));

    render(<ProfileRescue id="profile-err" />);

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));
    expect(screen.getByRole('status')).toHaveTextContent('Could not read the rescue copy.');
    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();

    mockedReadProfileRescue
      .mockResolvedValueOnce('rescue-payload')
      .mockRejectedValueOnce(new Error('re-read failed'));

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));
    await user.click(screen.getByRole('button', { name: 'Download rescue text' }));

    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Download rescue text' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Could not verify the rescue copy/i);

    mockedReadProfileRescue
      .mockResolvedValueOnce('rescue-payload')
      .mockResolvedValueOnce('rescue-payload');
    mockedStartLocalDataDownload.mockReturnValueOnce('failed');

    await user.click(screen.getByRole('button', { name: 'Check for rescue copy' }));
    await user.click(screen.getByRole('button', { name: 'Download rescue text' }));

    expect(mockedStartLocalDataDownload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('This download could not start.');
  });

  it('disables buttons and marks the region busy while reading', async () => {
    const user = userEvent.setup();
    const pendingCheck = deferred<string | null>();
    const pendingDownloadRead = deferred<string | null>();
    mockedReadProfileRescue
      .mockReturnValueOnce(pendingCheck.promise)
      .mockReturnValueOnce(pendingDownloadRead.promise);
    mockedStartLocalDataDownload.mockReturnValue('started');

    render(<ProfileRescue id="profile-busy" />);

    const region = screen.getByRole('region', { name: 'Save a rescue copy' });
    const checkButton = screen.getByRole('button', { name: 'Check for rescue copy' });

    await user.click(checkButton);
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(checkButton).toBeDisabled();

    pendingCheck.resolve('busy-test-text');
    await waitFor(() => expect(checkButton).toBeEnabled());
    expect(region).toHaveAttribute('aria-busy', 'false');

    const downloadButton = screen.getByRole('button', { name: 'Download rescue text' });
    await user.click(downloadButton);

    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(checkButton).toBeDisabled();
    expect(downloadButton).toBeDisabled();
    expect(mockedStartLocalDataDownload).not.toHaveBeenCalled();

    pendingDownloadRead.resolve('busy-test-text');
    await waitFor(() => expect(downloadButton).toBeEnabled());
    expect(region).toHaveAttribute('aria-busy', 'false');
    expect(mockedStartLocalDataDownload).toHaveBeenCalledTimes(1);
  });
});
