import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { config } from '../../config/env';
import type { PropertyRow } from '../../lib/db/types';
import type { AppSettings } from '../../lib/settings/appSettings';
import { AuthShell, authStyles as a } from '../layout/AuthShell';
import { PresentationScreen, type ClientProperty } from './PresentationScreen';

type LoadState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'pin'; name: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; client: ClientProperty; properties: PropertyRow[]; settings: AppSettings };

function Message({ children }: { children: ReactNode }) {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-fg-muted)', fontSize: 14, padding: 32, textAlign: 'center' }}>
      {children}
    </div>
  );
}

function PinGate({ slug, name, onUnlocked }: { slug: string; name: string; onUnlocked: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch(`/api/map/${encodeURIComponent(slug)}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    if (res.ok) return onUnlocked();
    const body = await res.json().catch(() => ({}));
    setError((body as { error?: string }).error ?? 'Incorrect PIN');
    setBusy(false);
  }

  return (
    <AuthShell>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column' }}>
        <img src="/colliers-logo.svg" alt="Colliers" style={a.logo} />
        <div style={a.eyebrow}>Prepared for {name}</div>
        <h2 style={a.heading}>Enter your PIN</h2>
        <p style={a.desc}>This map is private. Enter the PIN you were sent to view it.</p>
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          inputMode="numeric"
          autoFocus
          autoComplete="one-time-code"
          aria-label="PIN"
          style={{ ...a.input, fontSize: 18, letterSpacing: '0.2em' }}
        />
        {error && <div style={a.error}>{error}</div>}
        <button type="submit" disabled={busy || !pin} style={{ ...a.button, opacity: busy || !pin ? 0.6 : 1 }}>
          {busy ? 'Checking…' : 'View map'}
        </button>
      </form>
    </AuthShell>
  );
}

/** Client-facing map for one prospect (/map/[slug]). Read-only; no bounds box, settings or editing. */
export default function ClientMapApp({ slug }: { slug: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/map/${encodeURIComponent(slug)}`, { credentials: 'same-origin' });
      const body = await res.json().catch(() => ({}));
      if (res.status === 404) return setState({ status: 'notFound' });
      if (res.status === 401 && body.pinRequired) return setState({ status: 'pin', name: body.name ?? '' });
      if (!res.ok) throw new Error(body.error ?? 'Request failed');
      setState({ status: 'ready', client: body.client, properties: body.properties, settings: body.settings });
    } catch (err) {
      console.error('Failed to load map:', err);
      setState({ status: 'error', message: 'Unable to load this map right now. Please try again shortly.' });
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div style={{ height: '100vh', overflow: 'hidden', fontFamily: 'var(--font-sans)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ height: 56, flex: 'none', background: 'var(--color-white)', borderBottom: '2px solid var(--color-dark-blue)', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 10, boxShadow: 'var(--shadow-sm)', position: 'relative', zIndex: 20 }}>
        <img src="/colliers-logo.svg" alt="Colliers" style={{ height: 32, display: 'block' }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-deep-blue)', lineHeight: 1.1 }}>{config.appTitle}</div>
          <div style={{ fontSize: 10.5, color: 'var(--color-fg-muted)', letterSpacing: '0.02em' }}>
            {state.status === 'ready' ? `Prepared for ${state.client.name}` : config.appSubtitle}
          </div>
        </div>
      </header>
      {state.status === 'loading' && <Message>Loading…</Message>}
      {state.status === 'notFound' && <Message>This map link is not available.</Message>}
      {state.status === 'error' && <Message>{state.message}</Message>}
      {state.status === 'pin' && <PinGate slug={slug} name={state.name} onUnlocked={() => void load()} />}
      {state.status === 'ready' && (
        <PresentationScreen client={state.client} properties={state.properties} settings={state.settings} />
      )}
    </div>
  );
}
