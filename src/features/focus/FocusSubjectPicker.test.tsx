import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FocusSubjectPicker, type FocusSubjectPickerProps } from './FocusSubjectPicker';

function ControlledPicker(
  props: Omit<FocusSubjectPickerProps, 'value' | 'onChange'> & {
    initialValue?: string;
    onChangeSpy?: (value: string) => void;
  },
) {
  const { initialValue = '', onChangeSpy, ...rest } = props;
  const [value, setValue] = useState(initialValue);
  return (
    <FocusSubjectPicker
      {...rest}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChangeSpy?.(next);
      }}
    />
  );
}

describe('FocusSubjectPicker', () => {
  it('leaves navigation and selection to the input method while composing', async () => {
    const user = userEvent.setup();
    render(<ControlledPicker subjects={['Biology', 'Maths']} disabled={false} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    fireEvent.keyDown(input, { key: 'ArrowDown', isComposing: true });
    expect(input).not.toHaveAttribute('aria-activedescendant');
    await user.keyboard('{ArrowDown}');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(input).toHaveValue('');
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not automatically select a subject on render, focus, or filtering', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ControlledPicker
        subjects={['Biology', 'Maths', 'Physics']}
        disabled={false}
        onChangeSpy={onChange}
      />,
    );

    const input = screen.getByRole('combobox', { name: 'Subject (optional)' });
    expect(input).toHaveValue('');
    expect(onChange).not.toHaveBeenCalled();

    await user.click(input);
    expect(screen.getByRole('listbox', { name: 'Subject suggestions' })).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(onChange).not.toHaveBeenCalled();

    await user.type(input, 'mat');
    expect(input).toHaveValue('mat');
    expect(onChange).toHaveBeenLastCalledWith('mat');

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Maths');
    expect(options[0]).toHaveAttribute('aria-selected', 'false');

    await user.keyboard('{Enter}');
    expect(input).toHaveValue('mat');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('normalizes, deduplicates, sorts subjects and supports click selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ControlledPicker
        subjects={['  Physics  ', 'maths', 'Maths', '', '   ', 'Biology']}
        disabled={false}
        onChangeSpy={onChange}
      />,
    );

    const input = screen.getByRole('combobox', { name: 'Subject (optional)' });
    await user.click(input);

    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Biology',
      'maths',
      'Physics',
    ]);

    await user.click(screen.getByRole('button', { name: 'Physics' }));
    expect(input).toHaveValue('Physics');
    expect(onChange).toHaveBeenLastCalledWith('Physics');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports keyboard navigation, Escape dismissal, and direct entry normalization on blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <div>
        <ControlledPicker
          subjects={['Biology', 'Chemistry', 'Maths']}
          disabled={false}
          onChangeSpy={onChange}
        />
        <button type="button">Outside</button>
      </div>,
    );

    const input = screen.getByRole('combobox', { name: 'Subject (optional)' });
    await user.click(input);

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(input).toHaveValue('Chemistry');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '  Organic   Chemistry  ');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('  Organic   Chemistry  ');

    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(input).toHaveValue('Organic Chemistry');
    expect(onChange).toHaveBeenLastCalledWith('Organic Chemistry');
  });

  it('validates subject length using app limits and supports clearing', async () => {
    const user = userEvent.setup();

    render(
      <ControlledPicker
        subjects={['Maths']}
        initialValue={'a'.repeat(61)}
        disabled={false}
      />,
    );

    const input = screen.getByRole('combobox', { name: 'Subject (optional)' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Use 60 characters or fewer for the subject.');

    await user.click(screen.getByRole('button', { name: 'Clear subject' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('disables input, hides clear button, and prevents opening suggestions when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <FocusSubjectPicker
        subjects={['Biology', 'Maths']}
        value="Maths"
        onChange={onChange}
        disabled
      />,
    );

    const input = screen.getByRole('combobox', { name: 'Subject (optional)' });
    expect(input).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Clear subject' })).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.click(input);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
