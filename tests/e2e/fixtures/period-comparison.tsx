import { createRoot } from 'react-dom/client';
import { PeriodComparisonCard } from '../../../src/features/analytics/PeriodComparisonCard';
import { compareStudyPeriods } from '../../../src/domain/periodComparison';
import { PERIOD_TODAY, periodSessions } from '../../fixtures/period-comparison';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';

const params = new URLSearchParams(location.search);
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light';
const scenario = params.get('scenario');
const comparison = compareStudyPeriods(
  scenario === 'unavailable'
    ? { kind: 'unavailable' }
    : { kind: 'confirmed-sessions', sessions: scenario === 'empty' ? [] : periodSessions },
  scenario === 'invalid-date' ? '2026-12-32' : PERIOD_TODAY,
);

const root = document.getElementById('period-comparison-fixture');
if (!root) throw new Error('Missing study time comparison test entry point.');
createRoot(root).render(
  <main className="page">
    <h1>Comparison fixture</h1>
    <button className="text-button" type="button">Before comparison</button>
    <PeriodComparisonCard comparison={comparison} />
    <button className="text-button" type="button">After comparison</button>
  </main>,
);
