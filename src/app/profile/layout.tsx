import { PageTransition } from '@/components/layout/page-transition';
import type { Metadata } from 'next';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProfileLayout({ children }: LayoutProps<'/profile'>) {
  return (
    <PageTransition>
      <div className="mx-auto grid max-w-4xl gap-4">{children}</div>
    </PageTransition>
  );
}
