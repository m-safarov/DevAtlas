'use client';

import type { Locale } from '@/lib/locale';
import type { ReactNode } from 'react';
import { PageHeading } from '@/components/learning/page-heading';
import { useAccount } from '@/components/account/account-provider';
import { useLearningStore } from '@/stores/learning-store';
import { FINAL_LABEL } from './final-link';

export function FinalScreen({
  courseId,
  title,
  brief,
  children,
}: {
  courseId: string;
  title: Record<Locale, string>;
  brief: Record<Locale, string>;
  children: ReactNode;
}) {
  const locale = useLearningStore((s) => s.language);
  const ready = useLearningStore((s) => s.ready);
  const account = useAccount();
  return (
    <main className="mx-auto w-full min-w-0 max-w-4xl space-y-5 [overflow-wrap:anywhere]">
      <PageHeading
        title={title[locale]}
        back={courseId === 'react' ? '/courses/react' : '/courses/' + courseId + '/plan'}
      />
      <p className="max-w-prose leading-7">{brief[locale]}</p>
      <section aria-label={FINAL_LABEL[locale]} key={account.user?.id ?? 'guest'}>
        {ready && !account.loading ? (
          children
        ) : (
          <p role="status">
            {
              { en: 'Opening project…', ru: 'Открываем проект…', tg: 'Лоиҳа кушода мешавад…' }[
                locale
              ]
            }
          </p>
        )}
      </section>
    </main>
  );
}
