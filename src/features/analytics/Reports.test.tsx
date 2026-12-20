import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Session } from '../../domain/session';
import { Reports } from './Reports';

const session = (n: number, studyDate: string, subject: string, minutes: number, confidence: number): Session => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, studyDate, createdAt: n, subject, minutes, confidence,
});
const sessions = [
  session(1, '2026-12-19', 'Maths', 70, 4), session(2, '2026-12-13', 'Physics', 140, 2),
  session(3, '2026-12-10', 'Maths', 30, 5), session(4, '2026-11-12', 'Maths', 20, 3),
];
const props = { sessions, goalMinutes: 420, today: '2026-12-19' };

it('compares only elapsed weekdays when weeks begin on Monday', () => {
  render(<Reports {...props} weekStart="monday" />);
  expect(screen.getByText('14 December 2026 to 19 December 2026')).toBeVisible();
  expect(screen.getByText('7 December 2026 to 12 December 2026')).toBeVisible();
  expect(within(screen.getByRole('table', { name: 'Study time by subject' })).queryByText('Physics')).toBeNull();
});

it('shows weekly then matched monthly reports with a subject table', async () => {
  render(<Reports {...props} />);
  expect(screen.getAllByRole('term')[0]).toHaveTextContent('Last 7 days');
  expect(screen.getByText('3 h 30 min')).toBeVisible();
  const table = screen.getByRole('table', { name: 'Study time by subject' });
  expect(within(table).getByRole('row', { name: /Physics 2 h 20 min No sessions/ })).toBeVisible();
  await userEvent.selectOptions(screen.getByLabelText('Report period'), 'monthly');
  expect(screen.getAllByText('Month to date').length).toBeGreaterThan(0);
  expect(screen.getByText(/1 December 2026 to 19 December 2026/)).toBeVisible();
  expect(screen.getByText(/1 November 2026 to 19 November 2026/)).toBeVisible();
  expect(screen.getByText(/Full previous month \(1 November 2026 to 30 November 2026\)/)).toBeVisible();
});

it('filters confidence trends by subject and exposes ratings as text', async () => {
  render(<Reports {...props} />);
  expect(screen.getAllByText('3.0 / 5').length).toBeGreaterThan(0);
  await userEvent.selectOptions(screen.getByLabelText('Confidence subject'), 'physics');
  expect(screen.getByText('2.0 / 5')).toBeVisible();
  expect(screen.getAllByText('No ratings').length).toBeGreaterThan(0);
});

it('forecasts the goal, simulates a plan and rejects invalid minutes', async () => {
  render(<Reports {...props} />);
  expect(screen.getByText(/Estimated 2 h 40 min on 22 December 2026 \(38% of goal\)\./)).toBeVisible();
  const input = screen.getByLabelText('Planned minutes per day');
  await userEvent.type(input, '1441');
  expect(input).toBeInvalid();
  await userEvent.clear(input);
  await userEvent.type(input, '60');
  expect(input).toBeValid();
  expect(screen.getByText(/Estimated 4 h 10 min on 22 December 2026 \(59% of goal\)\./)).toBeVisible();
});

it('asks for more logs before forecasting and has a text alternative to the heatmap', () => {
  render(<Reports sessions={[sessions[0]!]} goalMinutes={420} today="2026-12-19" />);
  expect(screen.getByText(/at least two of the last 7 days/)).toBeVisible();
  const table = screen.getByRole('table', { name: 'Daily study times for the last 12 weeks' });
  expect(within(table).getAllByRole('row')).toHaveLength(85);
  expect(within(table).getByRole('row', { name: /19 December 2026 1 h 10 min/ })).toBeInTheDocument();
});

it('withholds reports when the local date is unverified', () => {
  render(<Reports {...props} today="not-a-date" />);
  expect(screen.getByText(/unavailable until the local date/)).toBeVisible();
});

it('describes empty weekly and monthly periods and every date in an empty heatmap', async () => {
  const user = userEvent.setup();
  render(<Reports {...props} sessions={[]} />);
  expect(screen.getByText('13 December 2026 to 19 December 2026')).toBeVisible();
  expect(screen.getByText('6 December 2026 to 12 December 2026')).toBeVisible();
  expect(screen.getAllByText('No sessions', { selector: 'dd' })).toHaveLength(2);
  expect(screen.getByText('No sessions in these periods.')).toBeVisible();
  expect(screen.getByText('No ratings in the last six weeks.')).toBeVisible();

  await user.selectOptions(screen.getByLabelText('Report period'), 'monthly');
  expect(screen.getByText('1 December 2026 to 19 December 2026')).toBeVisible();
  expect(screen.getByText('1 November 2026 to 19 November 2026')).toBeVisible();
  expect(screen.getAllByText('No sessions', { selector: 'dd' })).toHaveLength(2);
  expect(screen.getByText('Full previous month (1 November 2026 to 30 November 2026). No sessions.')).toBeVisible();

  await user.click(screen.getByText('View daily study times'));
  await user.tab();
  const daily = screen.getByRole('region', { name: 'Daily study times table' });
  expect(daily).toHaveFocus();
  const table = within(daily).getByRole('table', { name: 'Daily study times for the last 12 weeks' });
  expect(within(table).getAllByRole('cell', { name: 'No sessions' })).toHaveLength(84);
  const dates = within(table).getAllByRole('rowheader');
  expect(dates[0]).toHaveTextContent('19 December 2026');
  expect(dates[83]).toHaveTextContent('27 September 2026');
});

it('keeps report tables available in named keyboard-focusable scroll regions', async () => {
  const user = userEvent.setup();
  render(<Reports {...props} />);
  const subjects = screen.getByRole('region', { name: 'Study time by subject table' });
  expect(within(subjects).getByRole('table', { name: 'Study time by subject' })).toBeVisible();
  subjects.focus();
  expect(subjects).toHaveFocus();
  await user.selectOptions(screen.getByLabelText('Report period'), 'monthly');
  expect(within(subjects).getByRole('columnheader', { name: 'Month to date' })).toBeVisible();

  await user.click(screen.getByText('View daily study times'));
  const daily = screen.getByRole('region', { name: 'Daily study times table' });
  expect(within(daily).getByRole('row', { name: /19 December 2026 1 h 10 min/ })).toBeVisible();
  daily.focus();
  expect(daily).toHaveFocus();
});
