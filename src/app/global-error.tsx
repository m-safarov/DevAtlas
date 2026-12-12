'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ERROR_COPY } from '@/lib/error-copy';
import { useLearningStore } from '@/stores/learning-store';
import './globals.css';

/** Replaces the root layout when the layout itself fails, so it renders its own document. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const language = useLearningStore((state) => state.language);
  const copy = ERROR_COPY[language] ?? ERROR_COPY.ru;

  // The root layout's theme script did not run for this document.
  useEffect(() => {
    try {
      const theme = localStorage.getItem('devatlas-theme');
      if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
    } catch {
      // Use the default dark theme if storage is unavailable.
    }
  }, []);

  return (
    <html lang={language} data-theme="dark">
      <body>
        <div className="atlas-sky" aria-hidden="true">
          <div />
        </div>
        <title>{copy.title}</title>
        <main className="mx-auto flex min-h-svh w-full max-w-[640px] items-center justify-center px-4 py-12">
          <section
            role="alert"
            aria-labelledby="global-error-heading"
            className="glass-panel w-full p-6 sm:p-8"
          >
            <div className="mb-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--accent,#4338ca)] uppercase">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>{copy.eyebrow}</span>
            </div>
            <h1
              id="global-error-heading"
              className="text-2xl leading-tight font-bold text-[var(--text,#0f172a)] sm:text-3xl"
            >
              {copy.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-2,#475569)] sm:text-base">
              {copy.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={retry}
                className="gold-button inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 text-sm no-underline"
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>{copy.retry}</span>
              </button>
              <Link href="/" className="button subtle">
                {copy.home}
              </Link>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
