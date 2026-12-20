import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { POMODORO_PRESETS, type FocusConfig } from '../../domain/focusTimer';
import { FocusEstimate } from './FocusEstimate';

const at = (hour: number, minute = 0) => new Date(2026, 11, 20, hour, minute).getTime();
const classic: FocusConfig = { mode: 'pomodoro', timing: { ...POMODORO_PRESETS.classic }, transitions: 'manual' };

describe('FocusEstimate', () => {
  it('shows Pomodoro focus, breaks and local finish including the final break', () => {
    render(<FocusEstimate config={classic} nowMs={at(16)} />);
    const group = screen.getByRole('group', { name: 'Estimated session' });
    expect(group).toHaveTextContent('Planned focus1 h 40 min');
    expect(group).toHaveTextContent('Total breaks30 min');
    expect(group).toHaveTextContent('Estimated finish6:10 pm');
    expect(group).not.toHaveTextContent('December');
  });

  it('shows countdown focus and finish without breaks', () => {
    render(<FocusEstimate config={{ mode: 'countdown', minutes: 25 }} nowMs={at(9, 5)} />);
    expect(screen.getByText('Planned focus').nextSibling).toHaveTextContent('25 min');
    expect(screen.getByText('Estimated finish').nextSibling).toHaveTextContent('9:30 am');
    expect(screen.queryByText('Total breaks')).not.toBeInTheDocument();
  });

  it('shows the finish date when the cycle crosses midnight', () => {
    render(<FocusEstimate config={{ mode: 'countdown', minutes: 60 }} nowMs={at(23, 30)} />);
    expect(screen.getByText('Estimated finish').nextSibling).toHaveTextContent('12:30 am, 21 December 2026');
  });

  it('renders no estimates for a stopwatch or an invalid config', () => {
    const stopwatch = render(<FocusEstimate config={{ mode: 'stopwatch' }} nowMs={at(9)} />);
    expect(stopwatch.container).toBeEmptyDOMElement();
    const invalid = render(<FocusEstimate config={{ mode: 'countdown', minutes: 0 }} nowMs={at(9)} />);
    expect(invalid.container).toBeEmptyDOMElement();
  });
});
