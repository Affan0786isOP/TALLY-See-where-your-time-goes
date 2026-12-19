import { createRoot } from 'react-dom/client';
import { RestoreFileReview, type RestoreReviewDevice } from '../../src/features/dataProtection/RestoreFileReview';
import '../../src/styles/tokens.css';
import '../../src/styles/app.css';

let revision = 1;
const mode = new URLSearchParams(location.search).get('state');
const channel = new BroadcastChannel('tally-qa-fictional-restore-only');
function readDevice(): RestoreReviewDevice {
  if (mode === 'unavailable') return { kind: 'unavailable', reason: 'device-read' };
  return {
    kind: 'verified', revision: String(revision), populated: true, timer: mode === 'timer' ? 'running' : null,
    before: { sessions: revision, exams: 1, goalMinutes: 600, theme: 'light', focusSettings: [], presets: 0, pendingReviews: 0 },
  };
}
function subscribeDeviceChange(listener: () => void) {
  const onMessage = (event: MessageEvent<unknown>) => {
    if (event.data !== 'fixture-peer-advance') return;
    revision += 1;
    listener();
  };
  channel.addEventListener('message', onMessage);
  return () => channel.removeEventListener('message', onMessage);
}

createRoot(document.getElementById('root')!).render(
  <main>
    <h1>Fictional device only</h1>
    <button type="button" onClick={() => channel.postMessage('fixture-peer-advance')}>Advance fictional peer</button>
    <RestoreFileReview readDevice={readDevice} subscribeDeviceChange={subscribeDeviceChange} />
  </main>,
);
