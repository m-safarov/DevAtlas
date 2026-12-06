import { notFound } from 'next/navigation';
import { AdminUsers } from '@/components/admin/admin-users';
import { getAdminPageSession } from '@/lib/account/admin-page-session';

export default async function AdminPage() {
  if (!(await getAdminPageSession()).ok) notFound();
  return <AdminUsers section="overview" />;
}
