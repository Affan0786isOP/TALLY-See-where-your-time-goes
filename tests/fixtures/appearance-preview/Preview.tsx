import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { applyTheme, resolveTheme, systemPrefersDark } from '../../../src/app/theme';
import { Dashboard, type DataProps } from '../../../src/features/dashboard/Dashboard';
import { Navbar } from '../../../src/ui/Navbar';
import { dashboardExample } from '../dashboard';
import { appearanceFrom, type Appearance } from './appearance.mjs';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';
import '../density-preview/density-fixture.css';
import './appearance-preview.css';

const palette = ['system', 'light', 'dark'] as const;
const layouts = ['standard', 'compact'] as const;
const systemQuery = '(prefers-color-scheme: dark)';
const subscribe = (notify: () => void) => {
  const media = window.matchMedia?.(systemQuery);
  media?.addEventListener('change', notify);
  return () => media?.removeEventListener('change', notify);
};
const noAction = () => {};
const fixtureExams = [{ id: 'd5000000-0000-4000-8000-000000000011', name: 'Fictional science test', subject: 'Science', examDate: '2026-12-20' }];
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
  const [appearance, setAppearance] = useState<Appearance>(() => appearanceFrom(undefined));
  const systemDark = useSyncExternalStore(subscribe, systemPrefersDark, () => false);
  const resolved = resolveTheme(appearance.theme, systemDark);
  useLayoutEffect(() => { applyTheme(resolved); }, [resolved]);

  return (
    <>
      <Navbar route="dashboard" resolved={resolved}
        onChoose={theme => setAppearance(previous => ({ ...previous, theme }))}
        onAdd={noAction} />
      <main className="page">
        <h1>Dashboard</h1>
        <section className="appearance-preview" aria-labelledby="appearance-title">
          <h2 id="appearance-title">Appearance preview</h2>
          <p id="appearance-disclosure">Fictional study data. Changes apply only to this preview and are not saved.</p>
          <fieldset className="density-fixture-picker" aria-describedby="appearance-disclosure">
            <legend>Theme</legend>
            {palette.map(theme => (
              <label key={theme}>
                <input name="appearance-theme" type="radio" checked={appearance.theme === theme}
                  onChange={() => setAppearance(previous => ({ ...previous, theme }))} />
                <span>{theme[0]!.toUpperCase() + theme.slice(1)}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="density-fixture-picker" aria-describedby="appearance-disclosure">
            <legend>Dashboard spacing</legend>
            {layouts.map(density => (
              <label key={density}>
                <input name="appearance-density" type="radio" checked={appearance.density === density}
                  onChange={() => setAppearance(previous => ({ ...previous, density }))} />
                <span>{density[0]!.toUpperCase() + density.slice(1)}</span>
              </label>
            ))}
          </fieldset>
          <button type="button" className="text-button" aria-describedby="appearance-reset-scope"
            onClick={() => setAppearance(appearanceFrom(undefined))}>Reset appearance</button>
          <p id="appearance-reset-scope">Returns to System theme and Standard Dashboard spacing. Study data is not affected.</p>
        </section>
        <div className="density-fixture" data-fixture-density={appearance.density}>
          <Dashboard data={data} sessions={dashboardExample} exams={fixtureExams} today="2026-12-16"
            goalMinutes={600} unavailable={false} onEditGoal={noAction} />
        </div>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
