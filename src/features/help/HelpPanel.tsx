import { useState, type ComponentType } from 'react';
import type { HelpProps } from './Help';

export function HelpPanel({ separateProfile }: HelpProps) {
  const [Content, setContent] = useState<ComponentType<HelpProps> | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');

  async function load() {
    if (Content || status === 'loading') return;
    setStatus('loading');
    try {
      const { Help } = await import('./Help');
      setContent(() => Help);
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <details className="help-panel" onToggle={event => { if (event.currentTarget.open) void load(); }}>
      <summary>Help and walkthrough</summary>
      {status === 'loading' && <p role="status">Loading help…</p>}
      {status === 'failed' && <p role="alert">Help could not load. Check your connection.{' '}
        <button type="button" className="text-button" onClick={load}>Try again</button>
      </p>}
      {Content && <Content separateProfile={separateProfile} embedded />}
    </details>
  );
}
