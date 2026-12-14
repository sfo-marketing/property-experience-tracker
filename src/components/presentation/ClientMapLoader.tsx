'use client';
import dynamic from 'next/dynamic';

const ClientMapApp = dynamic(() => import('./ClientMapApp'), { ssr: false });

export function ClientMapLoader({ slug }: { slug: string }) {
  return <ClientMapApp slug={slug} />;
}
