import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { defaultPreferences, isPreferencesData, type PreferencesData } from '../../domain/preferences';
import { applyLayout } from './layout';
import { createTranslator } from './messages';
import { Preferences } from './Preferences';

const custom = (): PreferencesData => ({
  ...defaultPreferences(),
  theme: 'dark',
  layout: 'compact',
  reminders: { revisionEnabled: false, revisionAfterDays: 7, backupEnabled: false, snoozeDays: 7 },
});

function setup(preferences?: PreferencesData, save = vi.fn().mockResolvedValue(true)) {
  const user = userEvent.setup();
  const view = render(<Preferences preferences={preferences} save={save} />);
  return { user, save, ...view };
}

describe('Preferences', () => {
  it('shows System, Standard and the existing defaults without a stored value', () => {
    setup();
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
    expect(screen.getByLabelText('Subject is due after')).toHaveValue('3');
    expect(screen.getByRole('button', { name: 'Save preferences' })).toBeDisabled();
  });

  it('saves a complete, valid record and reports success', async () => {
    const { user, save } = setup();
    await user.click(screen.getByRole('radio', { name: 'Dark' }));
    await user.click(screen.getByRole('radio', { name: 'Compact' }));
    await user.selectOptions(screen.getByLabelText('Subject is due after'), '7');
    await user.click(screen.getByLabelText('Remind me to back up my data'));
    await user.selectOptions(screen.getByLabelText('Report week (the goal always uses the last 7 days)'), 'monday');
    await user.selectOptions(screen.getByLabelText('Time'), '24h');
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save preferences' }));
    expect(save).toHaveBeenCalledTimes(1);
    const saved = save.mock.calls[0]![0];
    expect(isPreferencesData(saved)).toBe(true);
    expect(saved).toMatchObject({ theme: 'dark', layout: 'compact', formats: { weekStart: 'monday', time: '24h' } });
    expect(saved.reminders).toMatchObject({ revisionAfterDays: 7, backupEnabled: false });
    expect(await screen.findByRole('status')).toHaveTextContent('Preferences saved.');
  });

  it('keeps edits and announces an alert when saving fails or throws', async () => {
    const save = vi.fn().mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('quota'));
    const { user } = setup(undefined, save);
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    await user.click(screen.getByRole('button', { name: 'Save preferences' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save preferences');
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Save preferences' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save preferences');
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  });

  it('resets only theme and layout, saving the stored reminders and formats unchanged', async () => {
    const stored = custom();
    const { user, save } = setup(stored);
    await user.click(screen.getByRole('button', { name: 'Reset appearance' }));
    expect(save).toHaveBeenCalledWith({ ...stored, theme: 'system', layout: 'standard' });
    expect(await screen.findByRole('status')).toHaveTextContent('Appearance reset');
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
    expect(screen.getByLabelText('Subject is due after')).toHaveValue('7');
  });

  it('does not persist unsaved reminder edits when resetting appearance', async () => {
    const stored = custom();
    const { user, save } = setup(stored);
    await user.selectOptions(screen.getByLabelText('First backup snooze option'), '3');
    await user.click(screen.getByRole('button', { name: 'Reset appearance' }));
    expect(save.mock.calls[0]![0].reminders.snoozeDays).toBe(7);
    expect(screen.getByLabelText('First backup snooze option')).toHaveValue('3');
  });

  it('leaves the draft alone and reports failure when a reset cannot be saved', async () => {
    const { user } = setup(custom(), vi.fn().mockResolvedValue(false));
    await user.click(screen.getByRole('button', { name: 'Reset appearance' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
  });

  it('follows a changed stored value only when there are no unsaved edits', () => {
    const { rerender } = setup(defaultPreferences());
    rerender(<Preferences preferences={custom()} save={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
  });

  it('keeps unsaved edits when the stored value changes underneath them', async () => {
    const { user, rerender } = setup(defaultPreferences());
    await user.click(screen.getByRole('radio', { name: 'Light' }));
    rerender(<Preferences preferences={custom()} save={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  });

  it('offers only approved languages and labelled groups', () => {
    setup();
    const language = screen.getByLabelText('Language');
    expect(within(language).getAllByRole('option').map(option => option.textContent)).toEqual(['English']);
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Dashboard layout' })).toBeInTheDocument();
  });

  it('previews the chosen formats', async () => {
    const { user } = setup();
    expect(screen.getByText('Example: 9 March 2026, 3:05 pm, 1 h 30 min')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Date'), 'iso');
    await user.selectOptions(screen.getByLabelText('Study time'), 'words');
    expect(screen.getByText('Example: 2026-03-09, 3:05 pm, 1 hour 30 minutes')).toBeInTheDocument();
  });
});

describe('localization helpers', () => {
  it('interpolates values and leaves unknown placeholders visible', () => {
    const t = createTranslator('en');
    expect(t('days', { count: 3 })).toBe('3 days');
    expect(t('days')).toBe('{count} days');
  });

  it('applies the layout attribute used by personalization.css', () => {
    const root = document.createElement('html');
    applyLayout('compact', root);
    expect(root.dataset.layout).toBe('compact');
  });
});
