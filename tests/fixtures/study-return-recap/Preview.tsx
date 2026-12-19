import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { StudyReturnRecap } from '../../../src/features/analytics/StudyReturnRecap';
import type { PeriodComparisonSource } from '../../../src/domain/periodComparison';
import type { Session } from '../../../src/domain/session';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';

const params = new URLSearchParams(location.search);
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light';
const sessions: Session[] = ['2026-12-12', '2026-12-16', '2026-12-18'].map((studyDate, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  studyDate, minutes: 30, subject: 'Fictional study', confidence: 4, createdAt: index,
}));

function Preview() {
  const [source, setSource] = useState<PeriodComparisonSource>({
    kind: 'confirmed-sessions', sessions: params.get('scenario') === 'empty' ? [] : sessions,
  });
  return (
    <main className="page">
      <h1>Private study recap fixture</h1>
      <p>Fictional sessions. This review page is not part of the normal app.</p>
      <button className="text-button" type="button" onClick={() => setSource({ kind: 'unavailable' })}>
        Simulate losing source verification
      </button>
      <StudyReturnRecap source={source} today="2026-12-19" />
    </main>
  );
}

const root = document.getElementById('recap-fixture');
if (!root) throw new Error('Missing recap fixture root.');
createRoot(root).render(<Preview />);
