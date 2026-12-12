import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { AdminShell } from '@/components/admin/admin-shell';
import { getAdminPageSession } from '@/lib/account/admin-page-session';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminPageSession();
  if (!session.ok) notFound();
  return (
    <div className="min-h-svh text-foreground">
      <header className="glass-panel mx-auto mt-4 max-w-7xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/settings"
            className="font-[family-name:var(--font-display)] text-2xl font-bold"
          >
            DevAtlas
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-7xl py-4">
        <AdminShell actorId={session.user.id}>{children}</AdminShell>
      </main>
    </div>
  );
}
