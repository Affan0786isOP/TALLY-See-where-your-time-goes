import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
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
  expect(screen.getByText('Science is due for revision')).toBeVisible();
  expect(screen.getByText('30%')).toBeVisible();
  expect(screen.queryByText('Add session')).toBeNull();
  expect(screen.getAllByRole('link', { name: 'Open TALLY' })).toHaveLength(2);
  expect(localStorage.getItem('tally.data')).toBe('broken');
  expect(localStorage.getItem('tally.recovery')).toBeNull();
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
