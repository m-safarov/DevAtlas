'use client';

import type { Locale } from '@/lib/locale';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useLearningStore } from '@/stores/learning-store';

export const FINAL_LABEL = { en: 'Final project', ru: 'Итоговый проект', tg: 'Лоиҳаи ҷамъбастӣ' };
export function FinalLink({
  courseId,
  title,
  preparation,
}: {
  courseId: string;
  title: Record<Locale, string>;
  preparation?: 'steps' | 'local';
}) {
  const locale = useLearningStore((s) => s.language);
  const path = '/courses/' + courseId + '/project';
  return (
    <div className="final-project glass-panel my-5 grid content-center gap-3 p-5">
      <Link
        href={path}
        className="flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-lg text-foreground hover:text-brand"
        prefetch={false}
      >
        <span>
          <span className="block text-sm text-muted-foreground">{FINAL_LABEL[locale]}</span>
          <strong>{title[locale]}</strong>
        </span>
        <ArrowRight size={18} aria-hidden="true" className="shrink-0" />
      </Link>
      {preparation && (
        <div className="flex flex-wrap gap-2 text-sm">
          {[1, 2].map((n) => (
            <Link
              className="button subtle"
              prefetch={false}
              key={n}
              href={path + (preparation === 'steps' ? '?stage=' : '#milestone-') + n}
            >
              {{ en: 'Practice', ru: 'Практика', tg: 'Машқ' }[locale]} {n}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
