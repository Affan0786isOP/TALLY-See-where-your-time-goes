import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Logo } from './ui/Logo';
import { ErrorBoundary } from './app/ErrorBoundary';
import './styles/tokens.css';
import './styles/app.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <main><h1><Logo /></h1></main>
    </ErrorBoundary>
  </StrictMode>,
);
