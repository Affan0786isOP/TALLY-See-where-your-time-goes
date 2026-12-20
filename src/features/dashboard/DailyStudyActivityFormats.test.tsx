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

describe('DailyStudyActivity formats', () => {
  it('keeps the built-in output with omitted and default formats', async () => {
    const { unmount } = render(<DailyStudyActivity source={source} today={TODAY} />);
    screen.getByText('View study time by day').click();
    await screen.findByRole('region', { name: 'Last 7 days' });
    expect(screen.getByText('16 Dec')).toBeVisible();
    expect(screen.getByText('16 December 2026')).toBeInTheDocument();
    expect(screen.getByText('1 h 30 min')).toBeVisible();
    const builtIn = body();
    unmount();
    await renderActivity(defaultPreferences().formats);
    expect(body()).toBe(builtIn);
  });

  it.each([
    ['iso', 'clock', '2026-12-16', '1:30'],
    ['dmy', 'words', '16/12/2026', '1 hour 30 minutes'],
    ['mdy', 'compact', '12/16/2026', '1 h 30 min'],
  ] as const)('shows a single %s date and %s duration', async (date, duration, label, time) => {
    await renderActivity({ ...defaultPreferences().formats, date, duration });
    expect(screen.getByText(label)).toHaveAttribute('datetime', TODAY);
    expect(screen.getByText(time)).toBeVisible();
    expect(screen.getAllByText('No logs')).toHaveLength(13);
  });
});
