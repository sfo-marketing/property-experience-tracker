import type { CSSProperties, ReactNode } from 'react';

const STRIPE = ['#25408F', '#FFD400', '#0C9ED9', '#ED1B34'];

const page: CSSProperties = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  background: 'radial-gradient(circle at 30% 20%, #25408F 0%, #000759 70%)',
  fontFamily: 'var(--font-sans)',
  overflow: 'auto',
};

const grid: CSSProperties = {
  position: 'absolute',
  inset: 0,
  opacity: 0.12,
  pointerEvents: 'none',
  backgroundImage:
    'linear-gradient(#4D93FF 1px, transparent 1px), linear-gradient(90deg, #4D93FF 1px, transparent 1px)',
  backgroundSize: '48px 48px',
};

/** Navy gradient + grid backdrop with a white, four-color-striped card (shared by landing, login and PIN gate). */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div style={page}>
      <div style={grid} />
      <AuthCard>{children}</AuthCard>
    </div>
  );
}

function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        position: 'relative',
        width: 400,
        maxWidth: '100%',
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 24px 64px rgba(0,7,89,.45)',
        overflow: 'hidden',
      }}
    >
      <div style={{ height: 6, display: 'flex' }}>
        {STRIPE.map((c) => (
          <div key={c} style={{ flex: 1, background: c }} />
        ))}
      </div>
      <div style={{ padding: '36px 40px 32px', display: 'flex', flexDirection: 'column' }}>{children}</div>
    </div>
  );
}

export const authStyles = {
  logo: { width: 120, display: 'block', marginBottom: 20 } satisfies CSSProperties,
  eyebrow: {
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '.16em',
    fontSize: 11,
    color: '#1C54F4',
    marginBottom: 8,
  } satisfies CSSProperties,
  heading: { fontWeight: 300, fontSize: 26, color: '#000759', margin: '0 0 8px' } satisfies CSSProperties,
  desc: { fontSize: 13, lineHeight: 1.6, color: '#7B8BBD', margin: '0 0 22px' } satisfies CSSProperties,
  label: {
    fontSize: 11,
    fontWeight: 700,
    color: '#7B8BBD',
    textTransform: 'uppercase',
    letterSpacing: '.06em',
    marginBottom: 5,
    marginTop: 14,
  } satisfies CSSProperties,
  input: {
    width: '100%',
    border: '1.5px solid #DBE5FF',
    borderRadius: 6,
    padding: '10px 12px',
    fontSize: 14,
    fontFamily: 'var(--font-sans)',
  } satisfies CSSProperties,
  error: { color: '#ED1B34', fontSize: 13, fontWeight: 600, marginTop: 14 } satisfies CSSProperties,
  button: {
    width: '100%',
    marginTop: 24,
    background: '#25408F',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: 13,
    fontFamily: 'var(--font-sans)',
    fontWeight: 700,
    fontSize: 15,
    cursor: 'pointer',
    textAlign: 'center',
    textDecoration: 'none',
    display: 'block',
  } satisfies CSSProperties,
};
