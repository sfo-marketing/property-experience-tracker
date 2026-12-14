import { requireAdminPage } from '@/lib/server/auth';
import { AdminLoader } from '@/components/admin/AdminLoader';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  await requireAdminPage('/admin');
  return <AdminLoader />;
}
