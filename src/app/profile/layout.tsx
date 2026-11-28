import { PageTransition } from '@/components/layout/page-transition';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <div className="mx-auto grid max-w-4xl gap-4">{children}</div>
    </PageTransition>
  );
}
