import { notFound } from 'next/navigation';
import { getAdminPageSession } from '@/lib/account/admin-page-session';
import { AdminUsers } from '@/components/admin/admin-users';
export default async function UserDetails({ params }: { params: Promise<{ userId: string }> }) {
  if (!(await getAdminPageSession()).ok) notFound();
  const { userId } = await params;
  return <AdminUsers key={userId} section="detail" userId={userId} />;
}
