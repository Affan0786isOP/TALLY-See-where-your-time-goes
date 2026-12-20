import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { PERIOD_TODAY, periodSessions } from '../../../tests/fixtures/period-comparison';
import { compareStudyPeriods } from '../../domain/periodComparison';
import { defaultPreferences } from '../../domain/preferences';
import type { Session } from '../../domain/session';
import { PeriodComparisonCard } from './PeriodComparisonCard';

const derive = (sessions: readonly Session[], today = PERIOD_TODAY) => compareStudyPeriods({ kind: 'confirmed-sessions', sessions }, today);

it('shows both exact date ranges, readable totals and an absolute comparison', () => {
  const { container } = render(<PeriodComparisonCard comparison={derive(periodSessions)} />);
  expect(screen.getByRole('region', { name: 'Weekly comparison' })).toBeVisible();
  expect(screen.getByText('Last 7 days', { exact: true })).toBeVisible();
  expect(screen.getByText('Previous 7 days', { exact: true })).toBeVisible();
  const dates = [...container.querySelectorAll('time')].map(time => [time.dateTime, time.textContent]);
  expect(dates).toEqual([
    ['2026-12-13', '13 December 2026'], ['2026-12-19', '19 December 2026'],
    ['2026-12-06', '6 December 2026'], ['2026-12-12', '12 December 2026'],
  ]);
  expect(screen.getByText('1 h 30 min')).toBeVisible();
  expect(screen.getByText('30 min')).toBeVisible();
  expect(screen.getByText('1 h more logged than in the previous 7 days.')).toBeVisible();
  expect(screen.getByText(/today, which is still in progress/)).not.toBeVisible();
  const bars = [...container.querySelectorAll('.period-comparison__fill')].map(bar => Number(bar.getAttribute('width')));
  expect(bars[0]).toBe(100);
  expect(bars[1]).toBeCloseTo(100 / 3);
  expect(container.querySelectorAll('svg[aria-hidden="true"][focusable="false"]')).toHaveLength(2);
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
});

it('renders a day rollover from the caller supplied result without an announcement', () => {
  const { container, rerender } = render(<PeriodComparisonCard comparison={derive(periodSessions)} />);
  rerender(<PeriodComparisonCard comparison={derive(periodSessions, '2026-12-20')} />);
  expect(screen.getByText('14 December 2026')).toBeVisible();
  expect(screen.getByText('20 December 2026')).toBeVisible();
  expect(screen.getByText('3 h')).toBeVisible();
  expect(screen.getByText('50 min')).toBeVisible();
  expect(screen.getByText('2 h 10 min more logged than in the previous 7 days.')).toBeVisible();
  expect(container.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
});

it('applies date and duration preferences to both ranges, totals and the change', () => {
  const comparison = derive(periodSessions);
  const defaults = defaultPreferences().formats;
  const { container, rerender } = render(<PeriodComparisonCard comparison={comparison}
    formats={{ ...defaults, date: 'dmy', duration: 'clock', weekStart: 'monday' }} />);
  const dates = [...container.querySelectorAll('time')].map(time => [time.dateTime, time.textContent]);
  expect(dates).toEqual([
    ['2026-12-13', '13/12/2026'], ['2026-12-19', '19/12/2026'],
    ['2026-12-06', '06/12/2026'], ['2026-12-12', '12/12/2026'],
  ]);
  expect(screen.getByText('1:30')).toBeVisible();
  expect(screen.getByText('0:30')).toBeVisible();
  expect(screen.getByText('1:00 more logged than in the previous 7 days.')).toBeVisible();
  rerender(<PeriodComparisonCard comparison={comparison} formats={defaults} />);
  expect(screen.getByText('13 December 2026')).toBeVisible();
  expect(screen.getByText('1 h 30 min')).toBeVisible();
});

it('omits delta and both bars when either period has no recorded minutes', () => {
  const { container, rerender } = render(<PeriodComparisonCard comparison={derive([periodSessions[4]!])} />);
  expect(screen.getByText('1 h')).toBeVisible();
  expect(screen.getByText('No saved sessions for these dates')).toBeVisible();
  expect(screen.queryByText(/more logged|less logged|same time/i)).not.toBeInTheDocument();
  expect(container.querySelector('svg')).toBeNull();
  rerender(<PeriodComparisonCard comparison={derive([])} />);
  expect(screen.getAllByText('No saved sessions for these dates')).toHaveLength(2);
  expect(screen.queryByText('0 min')).not.toBeInTheDocument();
});

it('distinguishes unreadable records from no sessions and invalid dates', () => {
  const { container, rerender } = render(<PeriodComparisonCard comparison={compareStudyPeriods({ kind: 'unavailable' }, PERIOD_TODAY)} />);
  expect(screen.getAllByText('Records unavailable')).toHaveLength(2);
  expect(screen.getByText(/could not be verified/)).toBeVisible();
  expect(screen.getByText('13 December 2026')).toBeVisible();
  expect(screen.queryByText('No saved sessions for these dates')).not.toBeInTheDocument();
  expect(container.querySelector('svg')).toBeNull();
  rerender(<PeriodComparisonCard comparison={derive(periodSessions, '2026-12-32')} />);
  expect(screen.getByText(/local date could not be verified/)).toBeVisible();
  expect(container.querySelector('time')).toBeNull();
  expect(screen.queryByText('Records unavailable')).not.toBeInTheDocument();
});

it('describes absolute less and equal positive times without percentages', () => {
  const { rerender } = render(<PeriodComparisonCard comparison={derive([
    { ...periodSessions[1]!, minutes: 40 }, { ...periodSessions[4]!, minutes: 30 },
  ])} />);
  expect(screen.getByText('10 min less logged than in the previous 7 days.')).toBeVisible();
  rerender(<PeriodComparisonCard comparison={derive([
    { ...periodSessions[1]!, minutes: 30 }, { ...periodSessions[4]!, minutes: 30 },
  ])} />);
  expect(screen.getByText('Same time logged in both periods.')).toBeVisible();
  expect(screen.queryByText(/%/)).not.toBeInTheDocument();
});

it('keeps the explanation and both surrounding controls reachable', async () => {
  const user = userEvent.setup();
  render(<>
    <button type="button">Before</button>
    <PeriodComparisonCard comparison={derive(periodSessions)} />
    <button type="button">After</button>
  </>);
  const before = screen.getByRole('button', { name: 'Before' });
  const after = screen.getByRole('button', { name: 'After' });
  before.focus();
  await user.tab();
  expect(screen.getByText('How it works')).toHaveFocus();
  await user.click(screen.getByText('How it works'));
  expect(screen.getByText(/Saved sessions for this site/)).toBeVisible();
  await user.tab();
  expect(after).toHaveFocus();
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  expect(before).toHaveFocus();
});
