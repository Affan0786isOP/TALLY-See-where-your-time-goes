import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GoalEditor } from './GoalEditor';

type Overrides = { goalMinutes?: number; studied?: number; onSave?: (goal: number) => boolean; onCancel?: () => void; onDirtyChange?: (dirty: boolean) => void };
const open = ({ goalMinutes = 450, studied = 180, onSave = () => true, onCancel = () => {}, onDirtyChange = () => {} }: Overrides = {}) =>
  render(<GoalEditor goalMinutes={goalMinutes} studied={studied} onSave={onSave} onCancel={onCancel} onDirtyChange={onDirtyChange} />);

const hours = () => screen.getByLabelText('Hours') as HTMLInputElement;
const minutes = () => screen.getByLabelText('Minutes') as HTMLInputElement;
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

describe('GoalEditor (4.6 A, 5.2)', () => {
  it('is a named dialog prefilled from the current goal', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'Edit weekly goal' })).toBeInTheDocument();
    expect(screen.getByText('Today and the previous 6 days')).toBeInTheDocument();
    expect(hours()).toHaveValue('7');
    expect(minutes()).toHaveValue('30');
  });

  it('leaves minutes blank for a whole-hour goal', () => {
    open({ goalMinutes: 600 });
    expect(hours()).toHaveValue('10');
    expect(minutes()).toHaveValue('');
  });

  it('shows the live projection above Save goal and updates as the fields change', async () => {
    open();
    expect(screen.getByText('After saving · 40% · 3 h studied · 4 h 30 min left')).toBeInTheDocument();
    await userEvent.clear(hours());
    await userEvent.type(hours(), '2');
    await userEvent.clear(minutes());
    expect(screen.getByText('After saving · 150% · 3 h studied · 1 h over')).toBeInTheDocument();
  });

  it('hides the projection while the entry is invalid', async () => {
    open();
    await userEvent.clear(hours());
    await userEvent.clear(minutes());
    expect(screen.queryByText(/After saving/)).toBeNull();
  });

  it('saves hours and minutes as total minutes and keeps the dialog for the caller to close', async () => {
    const onSave = vi.fn(() => true);
    open({ onSave });
    await save();
    expect(onSave).toHaveBeenCalledWith(450);
  });

  it('accepts a blank hours field with minutes only (V-01) and the 1-minute minimum (F5-31)', async () => {
    const onSave = vi.fn(() => true);
    open({ onSave });
    await userEvent.clear(hours());
    await userEvent.clear(minutes());
    await userEvent.type(minutes(), '1');
    await save();
    expect(onSave).toHaveBeenCalledWith(1);
  });

  it('normalises decimal hours with blank minutes on blur (V-02)', async () => {
    open({ goalMinutes: 600 });
    await userEvent.clear(hours());
    await userEvent.type(hours(), '7.5');
    await userEvent.click(minutes()); // jsdom has no layout, so the dialog's Tab trap cannot move focus
    expect(hours()).toHaveValue('7');
    expect(minutes()).toHaveValue('30');
  });

  it('normalises when the minutes field holds zero', async () => {
    open({ goalMinutes: 600 });
    await userEvent.type(minutes(), '0');
    await userEvent.clear(hours());
    await userEvent.type(hours(), '7.5');
    await userEvent.click(minutes()); // jsdom has no layout, so the dialog's Tab trap cannot move focus
    expect(hours()).toHaveValue('7');
    expect(minutes()).toHaveValue('30');
  });

  it.each([['7.25', 435], ['7.5', 450]])('saves decimal %s h as %i minutes (F5-26/27)', async (text, expected) => {
    const onSave = vi.fn(() => true);
    open({ goalMinutes: 600, onSave });
    await userEvent.clear(hours());
    await userEvent.type(hours(), text);
    await save();
    expect(onSave).toHaveBeenCalledWith(expected);
  });

  it('rejects decimal hours combined with minutes and keeps the entry (V-03)', async () => {
    const onSave = vi.fn(() => true);
    open({ goalMinutes: 600, onSave });
    await userEvent.type(minutes(), '30');
    await userEvent.clear(hours());
    await userEvent.type(hours(), '7.5');
    await save();
    expect(onSave).not.toHaveBeenCalled();
    expect(await screen.findByText('Enter decimal hours or separate hours and minutes.')).toBeInTheDocument();
    expect(hours()).toHaveValue('7.5');
    expect(minutes()).toHaveValue('30');
  });

  it.each([
    ['', '', 'Weekly goal is required.', 'F5-10', 'hours'],
    ['0', '', 'Enter a weekly goal from 1 minute to 168 hours.', 'F5-12', 'hours'],
    ['168', '1', 'Enter a weekly goal from 1 minute to 168 hours.', 'F5-13', 'hours'],
    ['7.51', '', 'Choose a goal that equals a whole number of minutes.', 'F5-28', 'hours'],
    ['1', '60', 'Enter a whole number of minutes from 0 to 59.', 'minutes range', 'minutes'],
    ['5', '1.5', 'Choose a goal that equals a whole number of minutes.', 'fractional minutes', 'minutes'],
  ])('rejects hours %j minutes %j with %j (%s) and focuses %s', async (h, m, message, _id, field) => {
    const onSave = vi.fn(() => true);
    open({ onSave });
    await userEvent.clear(hours());
    await userEvent.clear(minutes());
    if (h) await userEvent.type(hours(), h);
    if (m) await userEvent.type(minutes(), m);
    await save();
    expect(onSave).not.toHaveBeenCalled();
    const alert = await screen.findByText(message);
    expect(alert.closest('.field-error')).toBeInTheDocument();
    const invalid = field === 'minutes' ? minutes() : hours();
    const other = field === 'minutes' ? hours() : minutes();
    expect(invalid).toHaveFocus();
    expect(invalid).toHaveAttribute('aria-invalid', 'true');
    expect(invalid).toHaveAccessibleDescription(message);
    expect(other).not.toHaveAttribute('aria-invalid');
  });

  it('saves a corrected Minutes field without changing the entered Hours', async () => {
    const onSave = vi.fn(() => true);
    open({ goalMinutes: 300, onSave });
    await userEvent.type(minutes(), '1.5');
    await save();
    expect(onSave).not.toHaveBeenCalled();
    expect(minutes()).toHaveFocus();
    await userEvent.clear(minutes());
    await userEvent.type(minutes(), '15');
    expect(hours()).toHaveValue('5');
    expect(minutes()).not.toHaveAttribute('aria-invalid');
    await save();
    expect(onSave).toHaveBeenCalledExactlyOnceWith(315);
  });

  it('accepts the 168-hour maximum (F5-14)', async () => {
    const onSave = vi.fn(() => true);
    open({ onSave });
    await userEvent.clear(hours());
    await userEvent.type(hours(), '168');
    await userEvent.clear(minutes());
    await save();
    expect(onSave).toHaveBeenCalledWith(10080);
  });

  it('keeps the entry and says so when the save fails', async () => {
    const onSave = vi.fn(() => false);
    open({ onSave });
    await userEvent.clear(hours());
    await userEvent.type(hours(), '9');
    await userEvent.clear(minutes());
    await save();
    expect(onSave).toHaveBeenCalledWith(540);
    expect(screen.getByRole('alert')).toHaveTextContent('Your goal could not be saved. Your entry is still here, so you can try again.');
    expect(hours()).toHaveValue('9');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('clears a stale failure once the entry changes', async () => {
    open({ onSave: () => false });
    await save();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await userEvent.type(hours(), '1');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reports dirty only while the entry differs from the saved goal', async () => {
    const onDirtyChange = vi.fn();
    open({ onDirtyChange });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    await userEvent.type(hours(), '1');
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    await userEvent.type(hours(), '{Backspace}');
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it('cancels from the button and from Escape', async () => {
    const onCancel = vi.fn();
    open({ onCancel });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('keeps extreme goals and ratios wrapping instead of clipping (4.6)', () => {
    open({ goalMinutes: 1, studied: 10080 });
    expect(hours()).toHaveValue('');
    expect(minutes()).toHaveValue('1');
    expect(screen.getByText('After saving · 1,008,000% · 168 h studied · 167 h 59 min over')).toBeInTheDocument();
  });
});
