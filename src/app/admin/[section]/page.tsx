import { notFound } from 'next/navigation';
import { AdminUsers } from '@/components/admin/admin-users';
import { CommunityReports } from '@/components/admin/community-reports';
import AuditLog from '@/components/admin/audit-log';
import { getAdminPageSession } from '@/lib/account/admin-page-session';
import { adminSections } from '@/lib/account/admin-sections';

export default async function AdminSectionPage({ params }: {
  params: Promise<{ section: string }>;
}) {
  if (!(await getAdminPageSession()).ok) notFound();
  const { section } = await params;
  const selected = adminSections.find((name) => name === section && name !== 'overview');
  if (!selected) notFound();
  if (selected === 'audit') return <AuditLog version={0} />;
  return (
    <>
      <AdminUsers section={selected} />
      {selected === 'moderation' && <CommunityReports />}
    </>
  );
}
