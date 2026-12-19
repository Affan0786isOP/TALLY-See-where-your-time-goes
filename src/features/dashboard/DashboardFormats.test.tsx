import { render, screen } from '@testing-library/react';
import { dashboardExample } from '../../../tests/fixtures/dashboard';
import { defaultPreferences, type PreferencesData } from '../../domain/preferences';
import { Dashboard } from './Dashboard';

const TODAY = '2026-12-16';
const DATA = {
  sampleBlock: null, sampleFailed: false, backupPending: false, backupRetryFailed: false,
  onLoadSample: () => {}, onClear: () => {}, onRetryBackup: () => {},
};

function renderDashboard(formats?: PreferencesData['formats']) {
  return render(
    <Dashboard sessions={dashboardExample} goalMinutes={600} today={TODAY} unavailable={false}
      formats={formats} onEditGoal={() => {}} data={DATA} />,
  );
}

const rendered = () => document.body.textContent;

describe('Dashboard saved formats', () => {
  it('renders identical output without formats and with default formats', () => {
    const { unmount } = renderDashboard();
    const builtIn = rendered();
    unmount();
    renderDashboard(defaultPreferences().formats);
    expect(rendered()).toBe(builtIn);
  });

  it('applies the chosen duration format to totals, goal text and subject rows', () => {
    renderDashboard({ ...defaultPreferences().formats, duration: 'words' });
    expect(screen.getByText('of 10 hours')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Weekly goal progress' }).getAttribute('aria-valuetext'))
      .toMatch(/ of 10 hours$/);
    expect(screen.queryByText('of 10 h')).not.toBeInTheDocument();
  });

  it('applies the chosen date format to the week range and day labels', () => {
    renderDashboard({ ...defaultPreferences().formats, date: 'iso', duration: 'clock' });
    expect(screen.getByText(/2026-12-10–2026-12-16 · Last 7 days/)).toBeInTheDocument();
    expect(screen.getByText('of 10:00')).toBeInTheDocument();
  });
});
