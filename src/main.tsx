import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import './styles/tokens.css';
import './styles/app.css';

import { readEntry } from './storage/local';

if (!location.hash) {
  const destination = readEntry().hasRecords ? '#/dashboard' : '#/home';
  history.replaceState(history.state, '', destination);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
