import { render, screen, cleanup, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { added, lowest, progress, revised, total, updatedProgress, updatedTotal } from './example';
import { readEntry } from '../../storage/local';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, '', '/');
});

it('preserves unreadable records and shows only the fictional week on explicit Home', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  localStorage.setItem('tally.data', 'broken');
  history.replaceState(null, '', '/#/home');
  render(<App />);
  expect(screen.getAllByText('Science is due for revision')).toHaveLength(2);
  expect(screen.getByText('Last studied 3 days ago. Today’s session covers Motion.')).toBeVisible();
  expect(screen.getAllByText('30%')).toHaveLength(2);
  const days = screen.getByRole('list', { name: 'Sample study time by day' }).children;
  expect(days).toHaveLength(7);
  expect(days[3]).toHaveTextContent('Science30 min3 days agoThu');
  expect(days[5]).toHaveTextContent('English1 hSat');
  expect(days[6]).toHaveTextContent('Maths1 h 30 minToday');
  expect(screen.queryByText('Add session')).toBeNull();
  expect(screen.getAllByRole('link', { name: 'Open TALLY' })).toHaveLength(3);
  expect(localStorage.getItem('tally.data')).toBe('broken');
  expect(localStorage.getItem('tally.recovery')).toBeNull();
});

it('keeps the logged session and its revision result in reading order', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  history.replaceState(null, '', '/#/home');
  render(<App />);
  const session = within(screen.getByRole('region', { name: 'One more Science session.' }));
  expect(session.getAllByRole('heading', { level: 3 }).map(h => h.textContent?.trim()))
    .toEqual(['Session logged', 'What changed?']);
  const [previous, current] = session.getAllByRole('listitem');
  expect(previous).toHaveTextContent('ThursdayScience1/5');
  expect(current).toHaveTextContent('TodayScience4/5');
  expect(session.getByText('The three-day reminder has cleared.')).toBeVisible();
  expect(localStorage.getItem('tally.data')).toBeNull();
});

it('introduces the study tools after the example without adding controls or saved records', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  history.replaceState(null, '', '/#/home');
  render(<App />);
  const tools = within(screen.getByRole('region', { name: 'Beyond this week.' }));
  expect(tools.getAllByRole('heading', { level: 3 }).map(h => h.textContent))
    .toEqual(['History', 'Study streak', 'Exams']);
  expect(tools.queryByRole('button')).toBeNull();
  expect(tools.queryByRole('link')).toBeNull();
  expect(screen.getAllByRole('heading', { level: 2 }).slice(-3).map(h => h.textContent))
    .toEqual(['One more Science session.', 'Beyond this week.', 'Make time count.']);
  expect(localStorage.getItem('tally.data')).toBeNull();
});

it('keeps the site-data warning with the closing links and the account note in the opening', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  history.replaceState(null, '', '/#/home');
  render(<App />);
  const closing = within(screen.getByRole('region', { name: 'Make time count.' }));
  expect(closing.getByText('Clearing site data can erase your study records.')).toBeVisible();
  expect(screen.getAllByText(/No account needed/)).toHaveLength(1);
  expect(closing.getByRole('link', { name: 'Open TALLY' })).toHaveAttribute('href', '#/dashboard');
  expect(closing.getByRole('link', { name: 'About Tally' })).toHaveAttribute('href', '#/about');
});

it('distinguishes theme and goal preferences from actual study records', () => {
  const preferences = { schemaVersion: 1, theme: 'dark', goalMinutes: 240, sessions: [] };
  localStorage.setItem('tally.data', JSON.stringify(preferences));
  expect(readEntry()).toEqual({ theme: 'dark', hasRecords: false });
  const session = {
    id: '1fa1f704-99e8-48cc-87c5-53916e84be8a', createdAt: 1797465600000,
    studyDate: '2026-12-16', subject: 'English', minutes: 30, confidence: 4,
  };
  localStorage.setItem('tally.data', JSON.stringify({ ...preferences, sessions: [session] }));
  expect(readEntry().hasRecords).toBe(true);
});

it('keeps the historical low when today clears the reminder', () => {
  expect([total, progress.fill, updatedTotal, updatedProgress.fill, updatedProgress.remaining]).toEqual([180, 30, 210, 35, 390]);
  expect(added.confidence).toBe(4);
  expect(lowest).toMatchObject({ subject: 'Science', rating: 1 });
  expect(revised).toBe(true);
});

it('explains the separate comparison, reminder and rolling goal without saving the examples', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  history.replaceState(null, '', '/#/about');
  render(<App />);
  const comparison = within(await screen.findByRole('figure', { name: 'Same time, different confidence' }));
  const [maths, science] = comparison.getAllByRole('listitem');
  expect(maths).toHaveTextContent('Maths30 min4/5');
  expect(science).toHaveTextContent('Science30 min1/5');
  const reminder = within(screen.getByRole('region', { name: /What sets a reminder/ }));
  const [thursday, sunday, after] = reminder.getAllByRole('listitem');
  expect(thursday).toHaveTextContent(/Thursday.*Science.*1\/5/);
  expect(sunday).toHaveTextContent(/Sunday morning.*3 days ago.*Science due for revision/);
  expect(after).toHaveTextContent(/Motion.*clears the reminder.*1\/5 stays in your history.*4\/5/);
  expect(screen.getByText('Today')).toHaveAttribute('aria-current', 'date');
  expect(screen.getByText(/180 of 600 minutes/)).toHaveTextContent(/30%.*210 minutes/);
  expect(screen.getByText('210 ÷ 600 × 100 = 35%')).toBeVisible();
  expect(screen.getByText(/Clearing site data/)).toHaveTextContent(/browser profile/);
  expect(localStorage.length).toBe(0);
});
