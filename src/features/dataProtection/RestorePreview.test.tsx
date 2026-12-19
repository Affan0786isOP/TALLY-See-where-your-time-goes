import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RestorePreview, type RestorePreviewState } from './RestorePreview';

const verified = {
  kind: 'verified',
  filename: 'tally-backup-2026-12-19-093000.json',
  before: { sessions: 2, exams: 1, goalMinutes: 600, theme: 'system', focusSettings: [], presets: 0, pendingReviews: 2 },
  after: {
    sessions: 12, exams: 3, goalMinutes: 720, theme: 'dark',
    focusSettings: [{ label: 'Focus duration', value: '45 minutes' }], presets: 2, pendingReviews: 4,
  },
  populated: true,
  destinationTimer: null,
  reviews: { retained: 2, added: 2, skippedIncomingSameId: 1, needsReconciliation: 1 },
} satisfies RestorePreviewState;

it('renders verified before/after values and explicit replacement rather than a merge', () => {
  render(<RestorePreview state={verified} onCancel={vi.fn()} />);
  expect(screen.getByRole('region', { name: 'Restore preview' })).toBeInTheDocument();
  const table = within(screen.getByRole('table', { name: 'What would change' }));
  expect(table.getByRole('columnheader', { name: 'This device' })).toBeInTheDocument();
  expect(table.getByRole('columnheader', { name: 'After restore' })).toBeInTheDocument();

  const values = (name: RegExp) => within(table.getByRole('row', { name })).getAllByRole('cell').map(cell => cell.textContent);
  expect(values(/^Saved sessions/)).toEqual(['2', '12']);
  expect(values(/^Exams/)).toEqual(['1', '3']);
  expect(values(/^Weekly goal/)).toEqual(['10 h', '12 h']);
  expect(values(/^Theme/)).toEqual(['System', 'Dark']);
  expect(values(/^Focus settings/)).toEqual(['None saved', 'Focus duration: 45 minutes']);
  expect(values(/^Focus presets/)).toEqual(['0', '2']);
  expect(values(/^Pending reviews/)).toEqual(['2', '4']);
  expect(screen.getByText(/It does not merge study records/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();
});

it('shows pending draft policy, ambiguity, and a destination timer blocker distinctly', () => {
  render(<RestorePreview state={{ ...verified, destinationTimer: 'paused' }} onCancel={vi.fn()} />);
  expect(screen.getByText(/Pending reviews do not count/)).toBeVisible();
  expect(screen.getByText(/Device reviews retained/).nextElementSibling).toHaveTextContent('2');
  expect(screen.getByText(/Reviews added from backup/).nextElementSibling).toHaveTextContent('2');
  expect(screen.getByText(/device already has that draft ID/).nextElementSibling).toHaveTextContent('1');
  expect(screen.getByText(/need checking before/).nextElementSibling).toHaveTextContent('1');
  expect(screen.getByText(/Some of this may already be saved/)).toBeVisible();
  expect(screen.getByText(/timers are not included in backups/)).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent(/timer is paused on this device/);
  expect(screen.getByRole('button', { name: 'Replace with this backup' })).toBeDisabled();
});

it('offers backup before replacement on populated devices, and cancellation is the only exit callback', async () => {
  const user = userEvent.setup();
  const onBackupFirst = vi.fn();
  const onCancel = vi.fn();
  const { rerender } = render(<RestorePreview state={verified} onCancel={onCancel} onBackupFirst={onBackupFirst} />);
  await user.tab();
  const backup = screen.getByRole('button', { name: 'Back up this device first' });
  expect(backup).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onBackupFirst).toHaveBeenCalledTimes(1);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onCancel).toHaveBeenCalledTimes(1);
  rerender(<RestorePreview state={{ ...verified, populated: false }} onCancel={onCancel} onBackupFirst={onBackupFirst} />);
  expect(screen.queryByRole('button', { name: 'Back up this device first' })).not.toBeInTheDocument();
});

it('drops previous counts and the replacement control when the preview becomes stale', async () => {
  const user = userEvent.setup();
  const onPreviewAgain = vi.fn();
  const props = { onCancel: vi.fn(), onPreviewAgain };
  const view = render(<RestorePreview {...props} state={verified} />);
  expect(screen.getByRole('table')).toBeVisible();
  view.rerender(<RestorePreview {...props} state={{ kind: 'stale' }} />);
  expect(screen.getByRole('alert')).toHaveTextContent(/Your data changed after this preview/);
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Replace with this backup' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Preview again' }));
  expect(onPreviewAgain).toHaveBeenCalledTimes(1);
});

it.each([
  [{ kind: 'unavailable', reason: 'device-read' }, /Your saved data could not be verified/],
  [{ kind: 'unavailable', reason: 'file-read' }, /The file could not be read/],
  [{ kind: 'unavailable', reason: 'no-coordination' }, /unavailable in this browser/],
  [{ kind: 'unavailable', reason: 'existing-recovery' }, /another data operation is unfinished/i],
  [{ kind: 'invalid', error: { reason: 'too-large' } }, /larger than 5 MB/],
  [{ kind: 'invalid', error: { reason: 'newer-version' } }, /made by a newer Tally/],
] satisfies readonly [RestorePreviewState, RegExp][])('does not guess counts or show replacement for %o', (state, message) => {
  render(<RestorePreview state={state} onCancel={vi.fn()} />);
  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Replace with this backup' })).not.toBeInTheDocument();
});

it('shows the supplied validation count and the first three sanitized issue labels', () => {
  render(<RestorePreview state={{ kind: 'invalid', error: {
    reason: 'invalid-fields', problemCount: 12, problems: ['Duplicate session', 'Invalid date', 'Daily limit exceeded', 'Invalid confidence'],
  } }} onCancel={vi.fn()} />);
  const alert = within(screen.getByRole('alert'));
  expect(alert.getByText('12 problems found.')).toBeVisible();
  expect(alert.getAllByRole('listitem')).toHaveLength(3);
  expect(alert.queryByText('Invalid confidence')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('exposes a programmatically focusable title for a future modal host without stealing focus', () => {
  render(<RestorePreview state={verified} onCancel={vi.fn()} headingId="restore-dialog-title" headingLevel={2} />);
  const title = screen.getByRole('heading', { name: 'Restore preview', level: 2 });
  expect(title).toHaveAttribute('id', 'restore-dialog-title');
  expect(title).toHaveAttribute('tabindex', '-1');
  expect(title).not.toHaveFocus();
  expect(screen.getByRole('heading', { name: 'Pending reviews', level: 3 })).toBeVisible();
});
