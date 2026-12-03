'use client';

import Link from 'next/link';
import { ArrowUpRight, Database, Braces } from 'lucide-react';
import { LAB_COPY, labPath, labPlanName, type LabListing } from '@/lib/labs/market-copy';
import { useLearningStore } from '@/stores/learning-store';

export function LabCards({ labs }: { labs: readonly LabListing[] }) {
  const locale = useLearningStore((state) => state.language);
  const copy = LAB_COPY[locale];
  if (!labs.length) return null;
  return (
    <section aria-label={copy.labs} className="space-y-3">
      <h2 className="m-0 text-xl font-bold">{copy.labs}</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {labs.map((lab) => {
          const Icon = lab.kind === 'sql' ? Database : Braces;
          return (
            <Link
              href={labPath(lab.slug)}
              key={lab.slug}
              prefetch={false}
              className="group grid min-w-0 gap-2 rounded-xl border border-border bg-card p-4 text-foreground no-underline hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div className="flex items-center justify-between gap-3 text-xs font-medium">
                <span className="flex items-center gap-2 text-brand">
                  <Icon size={16} aria-hidden="true" />
                  {lab.kind === 'sql' ? 'SQL' : 'JavaScript'}
                </span>
                <span>{labPlanName(lab.plan, locale)}</span>
              </div>
              <h3 className="m-0 text-base font-semibold">{lab.title[locale]}</h3>
              <p className="m-0 text-sm text-muted-foreground">{lab.summary[locale]}</p>
              <span className="flex items-center justify-between border-t border-border pt-2 text-xs font-medium">
                {copy.exercises} · {lab.lessonCount}
                <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
