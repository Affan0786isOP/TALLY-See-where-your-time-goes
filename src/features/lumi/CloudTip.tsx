import { useLayoutEffect, useRef, useState } from 'react';
import { isTip, tips, type CoachingRequest } from './contract';

export function CloudTip({ endpoint, request }: { endpoint: string; request: CoachingRequest }) {
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);

  useLayoutEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, []);

  const send = async () => {
    if (active.current || !navigator.onLine) {
      if (!active.current) setResult('Offline. Local suggestions are still available.');
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setResult('');
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request), signal: controller.signal, credentials: 'omit',
        referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error',
      });
      if (!response.ok) throw new Error();
      const value: unknown = await response.json();
      if (!isTip(value) || controller.signal.aborted) throw new Error();
      setResult('AI-selected technique · ' + tips[value]);
    } catch {
      if (active.current === controller) setResult('Cloud tip unavailable. Keep using the local plan.');
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  };

  return (
    <details onToggle={event => {
      if (!event.currentTarget.open) {
        active.current?.abort();
        active.current = null;
        setBusy(false);
        setResult('');
      }
    }}>
      <summary>Optional AI study tip</summary>
      <p>For eligible teens aged 18 or younger using their own account. Hack Club AI and its model provider will receive this request and your network address. A stands for the suggested subject. Your subject name and notes stay here.</p>
      <code>{JSON.stringify(request)}</code>
      <p><button type="button" className="text-button" disabled={busy} onClick={send}>
        {busy ? 'Choosing a technique…' : 'Send once to Hack Club AI'}
      </button></p>
      <p role="status">{result}</p>
    </details>
  );
}
