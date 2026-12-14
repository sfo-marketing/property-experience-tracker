import { ClientMapLoader } from '@/components/presentation/ClientMapLoader';

export const dynamic = 'force-dynamic';

export default async function ClientMapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ClientMapLoader slug={slug} />;
}
