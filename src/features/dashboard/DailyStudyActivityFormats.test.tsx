import { render, screen } from '@testing-library/react';
import { defaultPreferences, type PreferencesData } from '../../domain/preferences';
import type { PeriodComparisonSource } from '../../domain/periodComparison';
import { DailyStudyActivity } from './DailyStudyActivity';

const TODAY = '2026-12-16';
const source = { kind: 'confirmed-sessions', sessions: [{ studyDate: TODAY, minutes: 90, id: '11111111-1111-4111-8111-111111111111', subject: 'Math', confidence: 3, createdAt: 1 }] } as PeriodComparisonSource;
async function renderActivity(formats?: PreferencesData['formats']) {
  render(<DailyStudyActivity source={source} today={TODAY} formats={formats} />);
  screen.getByText('View study time by day').click();
  await screen.findByRole('region', { name: 'Last 7 days' });
}
const body = () => document.body.textContent;

describe('DailyStudyActivity formats', async () => {
  it('keeps the built-in output with omitted and default formats', async () => {
    const { unmount } = render(<DailyStudyActivity source={source} today={TODAY} />);
    screen.getByText('View study time by day').click();
  await screen.findByRole('region', { name: 'Last 7 days' });
    const builtIn = body();
    unmount();
    await renderActivity(defaultPreferences().formats);
    expect(body()).toBe(builtIn);
  });

  it('formats dates and durations using preferences', async () => {
    await renderActivity({ ...defaultPreferences().formats, date: 'iso', duration: 'clock' });
    expect(screen.getAllByText('2026-12-16').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1:30').length).toBeGreaterThan(0);
  });
});
