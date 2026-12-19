import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../../src/app/App';
import FocusCandidate from '../../../src/features/focus/FocusCandidate';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';

// Exercise the real App + durable timer adapter on this disposable QA origin.
// Production never passes this capability while cross-store reset is gated.
createRoot(document.getElementById('root')!).render(<StrictMode><App focusFixture={FocusCandidate} /></StrictMode>);
