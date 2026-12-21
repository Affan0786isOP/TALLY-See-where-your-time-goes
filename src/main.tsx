import { StrictMode, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import './styles/tokens.css';
import './styles/app.css';
import './ui/keyboardViewport';

import { readEntry } from './storage/local';
import { selectionKey } from './storage/profileSelection';

let selected: string | null = null;
try { selected = localStorage.getItem(selectionKey); } catch { /* Existing storage-denial flow. */ }
if (!location.hash) {
  const destination = selected !== null || readEntry().hasRecords ? '#/dashboard' : '#/home';
  history.replaceState(history.state, '', destination);
}

const root = createRoot(document.getElementById('root')!);
function mount(props: ComponentProps<typeof App>) {
  root.render(<StrictMode><ErrorBoundary><App {...props} /></ErrorBoundary></StrictMode>);
}
if (selected === null) mount({});
else {
  const id = selected;
  root.render(<main className="page"><p role="status">Checking your local profile…</p></main>);
  void import('./app/profileRuntime').then(module => module.openProfile(id)).then(mount).catch(() => {
    const unavailable = (Rescue?: React.ComponentType<{ id: string }>) =>
      root.render(<main className="page">
        <h1>Profile unavailable</h1>
        <p role="alert">TALLY could not verify the selected profile. No records were changed.</p>
        {Rescue && <Rescue id={id} />}
        <button className="primary-button" onClick={() => location.reload()}>Try again</button>
        <button className="text-button" onClick={() => {
          try {
            if (localStorage.getItem(selectionKey) === id) localStorage.removeItem(selectionKey);
            location.reload();
          }
          catch { window.alert('Your browser blocked the profile switch.'); }
        }}>Open original profile</button>
      </main>);
    unavailable();
    void import('./features/dataProtection/ProfileRescue')
      .then(module => unavailable(module.ProfileRescue)).catch(() => { /* Keep retry and return available offline. */ });
  });
}
