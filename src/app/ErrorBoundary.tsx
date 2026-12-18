import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode; onReload?: () => void };

// Root crash containment (6B). The fallback reads no state, touches no storage
// and never retries; only the user's Reload leaves it.
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash">
        <div role="alert">
          <h1>Something went wrong</h1>
          <p>Tally stopped before it could finish loading this page. Your saved data was not changed.</p>
        </div>
        <button type="button" onClick={this.props.onReload ?? (() => location.reload())}>
          Reload
        </button>
      </main>
    );
  }
}
