import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inspectProfileBackup } from '../../storage/profileBackup';
import { initialProfile, type ProfileState } from '../../storage/profileModel';
import { projectRestore } from '../../storage/restoreProjection';
import { ProfileRestore } from './ProfileRestore';

vi.mock('../../storage/profileBackup', () => ({ inspectProfileBackup: vi.fn() }));
vi.mock('../../storage/restoreProjection', () => ({ projectRestore: vi.fn() }));

const inspect = vi.mocked(inspectProfileBackup);
const project = vi.mocked(projectRestore);
const device = initialProfile('p1') as ProfileState;
const incoming = { ...device, settings: { sound: true, destination: 'mini', transitions: 'auto-breaks' } } as ProfileState;
const projection = {
  data: { ...device.data, goalMinutes: 600 }, focus: device.focus,
  settings: incoming.settings, workspace: { plan: {} },
} as never;

function chooseFile(user: ReturnType<typeof userEvent.setup>) {
  const file = new File(['{}'], 'backup.json', { type: 'application/json' });
  Object.defineProperty(file, 'arrayBuffer', { value: async () => new ArrayBuffer(2) });
  return user.upload(screen.getByLabelText('Backup file'), file);
}

async function openPreview(user: ReturnType<typeof userEvent.setup>) {
  await chooseFile(user);
  await user.click(await screen.findByRole('button', { name: 'Restore' }));
  return screen.findByRole('heading', { name: 'Restore preview' });
}

function setup(commit = vi.fn().mockResolvedValue(true), read = vi.fn().mockResolvedValue(device)) {
  const onBackup = vi.fn();
  const user = userEvent.setup();
  render(<ProfileRestore read={read} commit={commit} onBackup={onBackup} />);
  return { user, commit, read, onBackup };
}

describe('ProfileRestore', () => {
  const reload = vi.fn();
  beforeEach(() => {
    reload.mockClear();
    vi.stubGlobal('location', { ...window.location, reload });
  });
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    vi.clearAllMocks();
    inspect.mockReturnValue({ kind: 'validated', profile: incoming } as never);
    project.mockReturnValue(projection);
  });

  it.each([
    ['invalid-json', /not a complete, valid Tally backup/],
    ['invalid-profile', /not a complete, valid Tally backup/],
    ['empty', /file is empty/],
    ['not-tally', /not a Tally backup/],
    ['newer-version', /newer version of Tally/],
    ['unsupported-version', /format version Tally cannot restore/],
  ])('refuses %s with its own message and no Restore button', async (kind, message) => {
    inspect.mockReturnValue({ kind } as never);
    const { user, read } = setup();
    await chooseFile(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was changed.');
    expect(screen.queryByRole('button', { name: 'Restore' })).not.toBeInTheDocument();
    expect(read).not.toHaveBeenCalled();
  });

  it('focuses the preview and lists transitions, workspace and focus settings before and after', async () => {
    const { user } = setup();
    expect(await openPreview(user)).toHaveFocus();
    const table = within(screen.getByRole('table', { name: 'What would change' }));
    const values = (name: RegExp) => within(table.getByRole('row', { name })).getAllByRole('cell').map(cell => cell.textContent);
    expect(values(/^Pomodoro transitions/)).toEqual(['Not set', 'Auto breaks']);
    expect(values(/^Focus settings/)).toEqual(['None saved', 'Sound on, opens Mini timer']);
    expect(values(/^Study plan/)).toEqual(['None', 'Saved']);
    expect(screen.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();
  });

  it('keeps Replace disabled until acknowledged, then commits the previewed profiles', async () => {
    const { user, commit } = setup();
    await openPreview(user);
    await user.click(screen.getByRole('checkbox', { name: /I understand this replaces the data/ }));
    await user.click(screen.getByRole('button', { name: 'Replace with this backup' }));
    expect(commit).toHaveBeenCalledWith(device, incoming);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('offers Back up first from the preview', async () => {
    const { user, onBackup } = setup();
    await openPreview(user);
    await user.click(screen.getByRole('button', { name: 'Back up this device first' }));
    expect(onBackup).toHaveBeenCalledTimes(1);
  });

  it('refuses a running Focus timer without opening a preview', async () => {
    const running = { ...device, focus: { ...device.focus, run: {} } } as never;
    const { user } = setup(undefined, vi.fn().mockResolvedValue(running));
    await chooseFile(user);
    await user.click(await screen.findByRole('button', { name: 'Restore' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A Focus timer is running or paused on this device.');
    expect(screen.queryByRole('heading', { name: 'Restore preview' })).not.toBeInTheDocument();
  });

  it('returns focus to Restore on Cancel and Escape', async () => {
    const { user } = setup();
    await openPreview(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Restore' })).toHaveFocus());
    await openPreview(user);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Restore' })).toHaveFocus());
  });

  it('drops a refused confirmation, then re-previews from a fresh read and stamp', async () => {
    const fresh = { ...device, stamp: { ...device.stamp, revision: device.stamp.revision + 3 } };
    const read = vi.fn().mockResolvedValueOnce(device).mockResolvedValueOnce(fresh);
    const commit = vi.fn().mockResolvedValue(false);
    const { user } = setup(commit, read);
    await openPreview(user);
    await user.click(screen.getByRole('checkbox', { name: /I understand/ }));
    await user.click(screen.getByRole('button', { name: 'Replace with this backup' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Restore could not be confirmed. Reload and check your records before trying again.',
    );
    expect(screen.queryByRole('button', { name: 'Replace with this backup' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Restore' })).toHaveFocus());

    await user.click(screen.getByRole('button', { name: 'Restore' }));
    await screen.findByRole('heading', { name: 'Restore preview' });
    // The acknowledgement does not carry over to the new preview.
    expect(screen.getByRole('checkbox', { name: /I understand/ })).not.toBeChecked();
    expect(project).toHaveBeenLastCalledWith(fresh, incoming, expect.objectContaining({ profile: 'p1', revision: 0 }));
    await user.click(screen.getByRole('checkbox', { name: /I understand/ }));
    await user.click(screen.getByRole('button', { name: 'Replace with this backup' }));
    expect(commit).toHaveBeenNthCalledWith(1, device, incoming);
    expect(commit).toHaveBeenNthCalledWith(2, fresh, incoming);
    expect(reload).not.toHaveBeenCalled();
  });
});
