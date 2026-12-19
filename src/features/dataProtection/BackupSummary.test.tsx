import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { expect, it, vi } from 'vitest';
import { BackupSummary } from './BackupSummary';

const inventory = {
  kind: 'ready', sessionCount: 8, examCount: 0, pendingReviewCount: 2, goalMinutes: 600,
  theme: 'light', focusSettings: [{ label: 'Focus duration', value: '25 minutes' }],
  presetCount: 1, excludedTimer: 'paused', filename: 'tally-backup-2026-12-19-103000.json',
} as const;
const lastStart = {
  kind: 'known', dateTime: '2026-12-18T21:00:00+05:30', dateLabel: '18 December 2026',
} as const;
const idle = { kind: 'idle' } as const;

it('shows verified categories, separately identifies excluded work and names the exact download', () => {
  render(<BackupSummary inventory={inventory} lastStart={lastStart} attempt={idle} onDownload={vi.fn()} onCancel={vi.fn()} />);
  expect(screen.getByRole('region', { name: 'Back up this device' })).toBeInTheDocument();
  for (const [label, value] of [['Saved sessions', '8'], ['Exams', '0'], ['Waiting reviews', '2'],
    ['Weekly goal', '10 h'], ['Theme', 'Light'], ['Focus presets', '1'], ['Focus duration', '25 minutes']] as const) {
    expect(screen.getByText(label).parentElement?.querySelector('dd')).toHaveTextContent(value);
  }
  expect(screen.getByText('18 December 2026')).toHaveAttribute('datetime', lastStart.dateTime);
  expect(screen.getByText(/Your paused timer stays on this device/)).toBeInTheDocument();
  expect(screen.getByText(/Waiting reviews stay unconfirmed/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download' })).toHaveAccessibleDescription(
    `File: ${inventory.filename} Anyone you share this file with can read your subjects and topics.`,
  );
});

it('does not use zero counts or expose Download when saved data is unavailable', () => {
  render(<BackupSummary
    inventory={{ kind: 'unavailable' }} lastStart={{ kind: 'unavailable' }}
    attempt={idle} onDownload={vi.fn()} onCancel={vi.fn()}
  />);
  expect(screen.getByText(/Backup contents are unavailable/)).toBeInTheDocument();
  expect(screen.getByText('Last backup start is unavailable.')).toBeInTheDocument();
  expect(screen.queryByText('Saved sessions')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Download' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
});

it('calls Download once and announces only a confirmed start without moving focus', async () => {
  const user = userEvent.setup();
  const onDownload = vi.fn();
  const onCancel = vi.fn();
  const props = { inventory, lastStart: { kind: 'none' } as const, onDownload, onCancel };
  const { rerender } = render(<BackupSummary {...props} attempt={idle} />);
  const download = screen.getByRole('button', { name: 'Download' });
  expect(screen.getByRole('status')).toBeEmptyDOMElement();

  await user.click(download);
  expect(onDownload).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();

  rerender(<BackupSummary {...props} attempt={{ kind: 'starting' }} />);
  expect(screen.getByRole('status')).toHaveTextContent('Preparing backup…');
  expect(download).toHaveAttribute('aria-disabled', 'true');
  await user.click(download);
  await user.keyboard('{Enter}');
  expect(onDownload).toHaveBeenCalledTimes(1);
  expect(download).toHaveFocus();

  rerender(<BackupSummary {...props} attempt={{ kind: 'failed' }} />);
  expect(screen.getByRole('alert')).toHaveTextContent(/could not start/);
  expect(download).not.toHaveAttribute('aria-disabled');
  expect(screen.getByText('No backup started yet.')).toBeInTheDocument();
  expect(download).toHaveFocus();

  rerender(<BackupSummary {...props} attempt={{ kind: 'started', filename: inventory.filename }} />);
  expect(screen.getByRole('status')).toHaveTextContent(`Backup started: ${inventory.filename}`);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(download).toHaveFocus();
});

it('fits inline keyboard order and lets its caller return focus after Escape or Cancel', async () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    const opener = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button type="button" ref={opener} aria-expanded={open} onClick={() => setOpen(true)}>Back up</button>
        {open && <BackupSummary
          inventory={inventory} lastStart={lastStart} attempt={idle} onDownload={vi.fn()}
          onCancel={() => { setOpen(false); opener.current?.focus(); }}
        />}
      </>
    );
  }
  const user = userEvent.setup();
  render(<Harness />);
  const opener = screen.getByRole('button', { name: 'Back up' });

  await user.click(opener);
  await user.tab();
  expect(screen.getByRole('button', { name: 'Download' })).toHaveFocus();
  await user.tab();
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  expect(cancel).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(opener).toHaveFocus();
  expect(opener).toHaveAttribute('aria-expanded', 'false');

  await user.click(opener);
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(opener).toHaveFocus();
  expect(screen.queryByRole('region', { name: 'Back up this device' })).not.toBeInTheDocument();
});
