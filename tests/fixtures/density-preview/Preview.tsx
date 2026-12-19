import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { ResolvedTheme } from '../../../src/app/theme';
import { Dashboard, type DataProps } from '../../../src/features/dashboard/Dashboard';
import { Navbar } from '../../../src/ui/Navbar';
import { dashboardExample } from '../dashboard';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';
import './density-fixture.css';

const fixtureTheme: ResolvedTheme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
const fixtureExams = [{
  id: 'd5000000-0000-4000-8000-000000000011',
  name: 'Fictional science test',
  subject: 'Science',
  examDate: '2026-12-20',
}];
const noAction = () => {};
const data: DataProps = {
  sampleBlock: 'Fictional records are already loaded for this layout comparison.',
  sampleFailed: false,
  backupPending: false,
  backupRetryFailed: false,
  onLoadSample: noAction,
  onClear: noAction,
  onRetryBackup: noAction,
};

function Preview() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');

  return (
    <>
      <Navbar route="dashboard" resolved={fixtureTheme} onChoose={noAction} onAdd={noAction} />
      <main className="page">
        <h1>Dashboard</h1>
        <p id="fixture-disclosure">Layout proof with fictional data. Spacing is not saved.</p>
        <fieldset className="density-fixture-picker" aria-describedby="fixture-disclosure">
          <legend>Dashboard spacing</legend>
          <label>
            <input name="density" type="radio" checked={density === 'comfortable'} onChange={() => setDensity('comfortable')} />
            <span>Comfortable</span>
          </label>
          <label>
            <input name="density" type="radio" checked={density === 'compact'} onChange={() => setDensity('compact')} />
            <span>Compact</span>
          </label>
        </fieldset>
        <div className="density-fixture" data-fixture-density={density}>
          <Dashboard
            data={data} sessions={dashboardExample} exams={fixtureExams} today="2026-12-16"
            goalMinutes={600} unavailable={false} onEditGoal={noAction}
          />
        </div>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
