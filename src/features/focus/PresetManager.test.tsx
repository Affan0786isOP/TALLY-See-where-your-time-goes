import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BUILTIN_ROUTINES, type FocusPreset, type FocusPresets } from '../../domain/focusPresets';
import type { FocusConfig } from '../../domain/focusTimer';
import { PresetManager, type PresetManagerProps } from './PresetManager';

const countdown25: FocusConfig = { mode: 'countdown', minutes: 25 };
const countdown45: FocusConfig = { mode: 'countdown', minutes: 45 };
const pomodoroClassic: FocusConfig = {
  mode: 'pomodoro',
  timing: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
  transitions: 'manual',
};

const samplePresets: FocusPreset[] = [
  { id: 'p1', name: 'Morning maths', config: countdown25, subject: 'Maths' },
  { id: 'p2', name: 'Deep reading', config: pomodoroClassic, subject: 'History' },
  { id: 'p3', name: 'Quick drill', config: { mode: 'countdown', minutes: 15 }, subject: '' },
  { id: 'p4', name: 'Open sprint', config: { mode: 'stopwatch' }, subject: 'Physics' },
];

function makeProps(overrides: Partial<PresetManagerProps> = {}): PresetManagerProps {
  const presets: FocusPresets = {
    items: samplePresets,
    pins: ['p1', 'p2'],
  };
  return {
    presets,
    config: countdown45,
    subject: 'Biology',
    busy: false,
    onCommand: vi.fn().mockResolvedValue(true),
    onSelect: vi.fn(),
    ...overrides,
  };
}

describe('PresetManager', () => {
  it('loads built-in timing without starting and allows pinning or unpinning without editing the routine', async () => {
    const user = userEvent.setup();
    const props = makeProps({ onBuiltin: vi.fn(), config: pomodoroClassic });
    const { rerender } = render(<PresetManager {...props} />);
    await user.click(screen.getByRole('button', { name: 'Classic · 25 min focus' }));
    expect(props.onBuiltin).toHaveBeenCalledExactlyOnceWith(pomodoroClassic.timing);
    expect(props.onCommand).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /^(Edit|Delete) Classic$/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pin Classic' }));
    expect(props.onCommand).toHaveBeenCalledExactlyOnceWith({ kind: 'pin-preset', id: 'builtin:classic' });
    rerender(<PresetManager {...props} presets={{ items: [], pins: ['builtin:classic'] }} />);
    await user.click(screen.getByRole('button', { name: 'Unpin Classic' }));
    expect(props.onCommand).toHaveBeenLastCalledWith({ kind: 'unpin-preset', id: 'builtin:classic' });
  });

  it('asks which pin to replace for a built-in and offers built-in replacements in countdown mode', async () => {
    const user = userEvent.setup();
    const props = makeProps({ presets: { items: samplePresets, pins: ['p1', 'p2', 'p3'] } });
    const { rerender } = render(<PresetManager {...props} config={pomodoroClassic} onBuiltin={vi.fn()} />);
    const pin = screen.getByRole('button', { name: 'Pin Classic' });
    await user.click(pin);
    expect(screen.getByRole('group', { name: /replace with Classic/ })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(pin).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(props.onCommand).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Replace Deep reading' }));
    expect(props.onCommand).toHaveBeenCalledExactlyOnceWith({ kind: 'pin-preset', id: 'builtin:classic', replaceId: 'p2' });
    rerender(<PresetManager {...props} presets={{ items: samplePresets, pins: BUILTIN_ROUTINES.map(item => item.id) }} />);
    expect(screen.queryByRole('button', { name: 'Classic · 25 min focus' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pin Open sprint' }));
    expect(screen.getAllByRole('button', { name: /^Replace / })).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Replace Classic' }));
    expect(props.onCommand).toHaveBeenLastCalledWith({ kind: 'pin-preset', id: 'p4', replaceId: 'builtin:classic' });
  });

  it('uses a legacy custom preset in place of a routine with the same ID', async () => {
    const user = userEvent.setup();
    const legacy = { id: 'builtin:classic', name: 'Legacy', config: countdown45, subject: '' };
    const props = makeProps({ onBuiltin: vi.fn(), presets: { items: [legacy, ...samplePresets], pins: [legacy.id, 'p1', 'p2'] } });
    render(<PresetManager {...props} />);
    expect(screen.queryByRole('button', { name: /Classic/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Legacy' }));
    expect(props.onSelect).toHaveBeenCalledExactlyOnceWith(legacy);
    await user.click(screen.getByRole('button', { name: 'Pin Open sprint' }));
    expect(screen.getByRole('button', { name: 'Replace Legacy' })).toBeInTheDocument();
  });

  it('validates name, saves current setup with optional subject, and retains edits on failure', async () => {
    const user = userEvent.setup();
    const onCommand = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const props = makeProps({
      presets: { items: [], pins: [] },
      subject: '  Maths  ',
      onCommand,
    });

    render(<PresetManager {...props} />);
    expect(screen.getByText('No custom presets saved yet.')).toBeInTheDocument();

    const nameInput = screen.getByLabelText('Preset name');
    const subjectInput = screen.getByLabelText('Subject (optional)');
    expect(subjectInput).toHaveValue('Maths');

    await user.click(screen.getByRole('button', { name: 'Save current setup' }));
    expect(onCommand).not.toHaveBeenCalled();
    expect(nameInput).toHaveFocus();
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAccessibleDescription('Preset name is required.');

    await user.type(nameInput, '  Evening review  ');
    await user.clear(subjectInput);
    await user.type(subjectInput, '  Organic   Chemistry  ');
    await user.click(screen.getByRole('button', { name: 'Save current setup' }));

    expect(onCommand).toHaveBeenCalledTimes(1);
    expect(onCommand).toHaveBeenLastCalledWith({
      kind: 'save-preset',
      preset: {
        id: expect.any(String),
        name: 'Evening review',
        config: countdown45,
        subject: 'Organic Chemistry',
      },
      replace: false,
    });
    expect(nameInput).toHaveValue('  Evening review  ');

    await user.click(screen.getByRole('button', { name: 'Save current setup' }));
    expect(onCommand).toHaveBeenCalledTimes(2);
    expect(nameInput).toHaveValue('');
    expect(subjectInput).toHaveValue('Maths');
  });

  it('selects a preset without running commands and deletes a preset', async () => {
    const user = userEvent.setup();
    const props = makeProps();
    render(<PresetManager {...props} />);

    await user.click(screen.getByRole('button', { name: 'Morning maths' }));
    expect(props.onSelect).toHaveBeenCalledExactlyOnceWith(samplePresets[0]);
    expect(props.onCommand).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete Deep reading' }));
    expect(props.onCommand).toHaveBeenCalledExactlyOnceWith({
      kind: 'delete-preset',
      id: 'p2',
    });
  });

  it('edits a preset by renaming or optionally updating timing with current config', async () => {
    const user = userEvent.setup();
    const props = makeProps({ config: countdown45 });
    render(<PresetManager {...props} />);

    await user.click(screen.getByRole('button', { name: 'Edit Morning maths' }));
    const nameInput = screen.getByLabelText('Preset name');
    const subjectInput = screen.getByLabelText('Subject (optional)');
    const updateTiming = screen.getByRole('checkbox', { name: 'Update timing with current setup' });

    expect(nameInput).toHaveValue('Morning maths');
    expect(subjectInput).toHaveValue('Maths');
    expect(updateTiming).not.toBeChecked();

    await user.clear(nameInput);
    await user.type(nameInput, 'Renamed maths');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(props.onCommand).toHaveBeenLastCalledWith({
      kind: 'save-preset',
      preset: {
        id: 'p1',
        name: 'Renamed maths',
        config: countdown25,
        subject: 'Maths',
      },
      replace: true,
    });

    await user.click(screen.getByRole('button', { name: 'Edit Deep reading' }));
    await user.click(screen.getByRole('checkbox', { name: 'Update timing with current setup' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(props.onCommand).toHaveBeenLastCalledWith({
      kind: 'save-preset',
      preset: {
        id: 'p2',
        name: 'Deep reading',
        config: countdown45,
        subject: 'History',
      },
      replace: true,
    });
  });

  it('pins, unpins, and requires explicit replacement when 3 presets are pinned', async () => {
    const user = userEvent.setup();
    const props = makeProps({
      presets: { items: samplePresets, pins: ['p1', 'p2'] },
    });
    const { rerender } = render(<PresetManager {...props} />);

    await user.click(screen.getByRole('button', { name: 'Unpin Morning maths' }));
    expect(props.onCommand).toHaveBeenLastCalledWith({ kind: 'unpin-preset', id: 'p1' });

    await user.click(screen.getByRole('button', { name: 'Pin Quick drill' }));
    expect(props.onCommand).toHaveBeenLastCalledWith({ kind: 'pin-preset', id: 'p3' });

    vi.mocked(props.onCommand).mockClear();
    rerender(
      <PresetManager
        {...props}
        presets={{ items: samplePresets, pins: ['p1', 'p2', 'p3'] }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Pin Open sprint' }));
    expect(props.onCommand).not.toHaveBeenCalled();
    expect(screen.getByText(/3 presets pinned\. Choose one to replace with Open sprint:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Replace Deep reading' }));
    expect(props.onCommand).toHaveBeenCalledExactlyOnceWith({
      kind: 'pin-preset',
      id: 'p4',
      replaceId: 'p2',
    });
  });

  it('disables new saves when config is null and disables all controls when busy', () => {
    const { rerender } = render(<PresetManager {...makeProps({ config: null })} />);
    expect(screen.getByRole('button', { name: 'Save current setup' })).toBeDisabled();

    rerender(<PresetManager {...makeProps({ busy: true })} />);
    expect(screen.getByLabelText('Preset name')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save current setup' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Morning maths' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Pin Quick drill' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Edit Morning maths' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete Morning maths' })).toBeDisabled();
  });
});
