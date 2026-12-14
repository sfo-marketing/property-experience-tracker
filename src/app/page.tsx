import Link from 'next/link';
import { AuthShell, authStyles as a } from '@/components/layout/AuthShell';

const title = process.env.NEXT_PUBLIC_APP_TITLE || 'Experience Tracker';
const subtitle = process.env.NEXT_PUBLIC_APP_SUBTITLE || 'Export Project';

// Public landing page: branding and a login button only. Client maps live at /map/<slug>
// and are reached through the private links Admin sends out.
export default function Home() {
  return (
    <AuthShell>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/colliers-logo.svg" alt="Colliers" style={a.logo} />
      <div style={a.eyebrow}>{subtitle}</div>
      <h1 style={a.heading}>{title}</h1>
      <p style={a.desc}>Property transactions, mapped. Sign in to manage listings and client maps.</p>
      <Link href="/admin/login" style={{ ...a.button, marginTop: 4 }}>
        Log in
      </Link>
    </AuthShell>
  );
}
