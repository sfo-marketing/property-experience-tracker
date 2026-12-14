'use client';
import dynamic from 'next/dynamic';

// Mapbox needs the browser; skip server rendering for the whole Admin app.
const AdminApp = dynamic(() => import('./AdminApp'), { ssr: false });

export function AdminLoader() {
  return <AdminApp />;
}
