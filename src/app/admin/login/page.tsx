'use client';
import { Suspense, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthShell, authStyles as a } from '@/components/layout/AuthShell';

function LoginForm() {
  const params = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(e.currentTarget);
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
    });
    if (res.ok) {
      const next = params.get('next');
      // Only follow same-site relative paths.
      window.location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/admin';
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError((body as { error?: string }).error ?? 'Sign-in failed.');
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
      <img src="/colliers-logo.svg" alt="Colliers" style={a.logo} />
      <div style={a.eyebrow}>{process.env.NEXT_PUBLIC_APP_SUBTITLE || 'Export Project'}</div>
      <h2 style={a.heading}>Admin Sign In</h2>
      <p style={a.desc}>Listings, print maps and client links are behind this login.</p>
      <label htmlFor="username" style={{ ...a.label, marginTop: 0 }}>Username</label>
      <input id="username" name="username" autoComplete="username" autoFocus required style={a.input} />
      <label htmlFor="password" style={a.label}>Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required style={a.input} />
      {error && <div style={a.error}>{error}</div>}
      <button type="submit" disabled={busy} style={{ ...a.button, cursor: busy ? 'wait' : 'pointer' }}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
