'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { PageHeading } from '@/components/learning/page-heading';
import { LAB_COPY, labPlanName, labPath, type LabListing } from '@/lib/labs/market-copy';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';

type TestCase = { setup?: string; args?: unknown[]; expected: unknown };
type Lesson = {
  id: string;
  title: string;
  teaching: string;
  task: string;
  hint: string;
  starter: string;
  tests: TestCase[];
};
type LabData = { lessons: Lesson[] };
type Grading = Awaited<ReturnType<typeof import('@/lib/labs/run-market-lab').runMarketLab>>;

function output(value: unknown) {
  return JSON.stringify(value, null, 2)?.slice(0, 5000) ?? '—';
}

export function LabExercise({
  lab,
  locale,
  lesson,
  onNext,
  exportSource = false,
}: {
  lab: Pick<LabListing, 'kind' | 'slug'>;
  locale: ActiveInterfaceLocale;
  lesson: Lesson;
  onNext?: () => void;
  exportSource?: boolean;
}) {
  const copy = LAB_COPY[locale];
  const key = 'market-lab/' + lab.slug + '/' + lesson.id;
  const draft = useLearningStore((s) => s.drafts[key]);
  const save = useLearningStore((s) => s.saveDraft);
  const code = draft ?? lesson.starter;
  const active = useRef(true);
  const [result, setResult] = useState<Grading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function check() {
    if (busy) return;
    setBusy(true);
    setError(false);
    setResult(null);
    try {
      const { runMarketLab } = await import('@/lib/labs/run-market-lab');
      const grade = await runMarketLab(lab.kind, code, lesson.tests);
      if (!active.current) return;
      setResult(grade);
      if (grade.passed) save(key + '/passed', code);
    } catch {
      if (active.current) setError(true);
    } finally {
      if (active.current) setBusy(false);
    }
  }

  return (
    <article className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6 [overflow-wrap:anywhere]">
      <h2 className="m-0 text-xl font-semibold">{lesson.title}</h2>
      <p className="m-0 max-w-prose whitespace-pre-line text-sm leading-7">{lesson.teaching}</p>
      <section className="space-y-1 border-l-4 border-primary pl-4">
        <h3 className="m-0 text-base font-semibold">{copy.task}</h3>
        <p className="m-0 whitespace-pre-line text-sm leading-6">{lesson.task}</p>
      </section>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">{copy.example}</summary>
        <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {lesson.tests[0]?.setup ?? output(lesson.tests[0]?.args)}
        </pre>
      </details>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">{copy.hint}</summary>
        <p className="max-w-prose leading-6">{lesson.hint}</p>
      </details>
      <label className="block text-sm font-semibold">
        {copy.editor} · {lab.kind === 'sql' ? 'SQL' : 'JavaScript'}
        <textarea
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          dir="ltr"
          rows={8}
          maxLength={16000}
          className="mt-2 block w-full min-w-0 rounded-lg border border-border bg-background p-3 font-mono text-sm font-normal leading-6"
          value={code}
          disabled={busy}
          onChange={(event) => {
            save(key, event.target.value);
            setResult(null);
            setError(false);
          }}
        />
      </label>
      <button
        type="button"
        className="button primary"
        disabled={busy || !code.trim()}
        onClick={() => void check()}
      >
        {busy ? copy.running : copy.run}
      </button>
      {exportSource && (
        <button
          type="button"
          className="button subtle"
          disabled={!code.trim()}
          onClick={() => {
            const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = lab.slug + '-' + lesson.id + (lab.kind === 'sql' ? '.sql' : '.js');
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          {
            {
              en: 'Download my final project',
              ru: 'Скачать мой итоговый проект',
              tg: 'Боргирии лоиҳаи ҷамъбастии ман',
            }[locale]
          }
        </button>
      )}
      <div aria-live="polite" role="status" className="space-y-2">
        {error && <p>{copy.unavailable}</p>}
        {result && (
          <>
            <p className="m-0 font-semibold">{result.passed ? copy.success : copy.failed}</p>
            {result.results.map((item, i) => (
              <details key={i} open={!item.passed} className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {copy.case} {i + 1} · {item.passed ? copy.passed : copy.failed}
                </summary>
                <div className="mt-2 grid min-w-0 gap-2 text-xs md:grid-cols-2">
                  <div className="min-w-0">
                    <strong>{copy.expected}</strong>
                    <pre className="overflow-x-auto">{output(item.expected)}</pre>
                  </div>
                  <div className="min-w-0">
                    <strong>{copy.actual}</strong>
                    <pre className="overflow-x-auto">{item.error || output(item.actual)}</pre>
                  </div>
                </div>
              </details>
            ))}
            {result.passed && onNext && (
              <button type="button" className="button subtle" onClick={onNext}>
                {copy.next}
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

function LabContents({
  lab,
  locale,
  accountId,
  openFinal,
}: {
  lab: LabListing;
  locale: ActiveInterfaceLocale;
  accountId?: string;
  openFinal: boolean;
}) {
  const copy = LAB_COPY[locale];
  const [data, setData] = useState<LabData | null>(null);
  const [status, setStatus] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [chapter, setChapter] = useState(openFinal ? Math.max(0, lab.lessonCount - 1) : 0);
  const drafts = useLearningStore((s) => s.drafts);

  useEffect(() => {
    let current = true;
    const controller = new AbortController();
    async function load() {
      let token: string | undefined;
      if (lab.plan !== 'start' && accountId) {
        const client = getSupabaseBrowserClient();
        if (client) {
          const session = await getSessionWithTimeout(client);
          if (session.data.session?.user.id === accountId)
            token = session.data.session.access_token;
        }
      }
      const response = await fetch('/api/labs/' + lab.slug + '?locale=' + locale, {
        cache: 'no-store',
        headers: token ? { Authorization: 'Bearer ' + token } : undefined,
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      });
      const payload = response.ok ? ((await response.json()) as LabData) : null;
      if (current) {
        setData(payload);
        setStatus(response.status);
      }
    }
    void load().catch(() => {
      if (current) setStatus(503);
    });
    return () => {
      current = false;
      controller.abort();
    };
  }, [lab.slug, lab.plan, locale, accountId, attempt]);

  if (!data) {
    if (!status) return <p role="status">{copy.loading}</p>;
    if (status === 401 || status === 403)
      return (
        <div className="panel space-y-3 p-5">
          <p>
            {copy.access} <strong>{labPlanName(lab.plan, locale)}</strong>.
          </p>
          <Link
            className="button primary"
            href={
              status === 401
                ? '/login?next=' +
                  encodeURIComponent(labPath(lab.slug) + (openFinal ? '?project=1' : ''))
                : '/plans'
            }
          >
            {status === 401 ? copy.login : copy.plans}
          </Link>
        </div>
      );
    return (
      <div role="status">
        <p>{copy.error}</p>
        <button
          type="button"
          className="button subtle"
          onClick={() => {
            setStatus(0);
            setAttempt((n) => n + 1);
          }}
        >
          {copy.retry}
        </button>
      </div>
    );
  }
  function isPassed(lesson: Lesson) {
    const key = 'market-lab/' + lab.slug + '/' + lesson.id;
    return (
      drafts[key + '/passed'] !== undefined &&
      drafts[key + '/passed'] === (drafts[key] ?? lesson.starter)
    );
  }
  const lesson = data.lessons[chapter];
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav
        aria-label={copy.exercises}
        className="h-fit min-w-0 rounded-xl border border-border bg-card p-3"
      >
        <p className="m-0 mb-3 text-sm font-semibold">
          {copy.progress} · {data.lessons.filter(isPassed).length}/{data.lessons.length}
        </p>
        {data.lessons.map((item, i) => (
          <button
            type="button"
            key={item.id}
            aria-current={i === chapter ? 'step' : undefined}
            className="block w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-muted aria-[current=step]:bg-primary-soft aria-[current=step]:font-semibold"
            onClick={() => setChapter(i)}
          >
            {i + 1}. {item.title}
            {isPassed(item) ? ' ✓' : ''}
          </button>
        ))}
      </nav>
      <LabExercise
        key={lesson.id}
        lab={lab}
        locale={locale}
        lesson={lesson}
        exportSource={chapter === data.lessons.length - 1}
        onNext={chapter + 1 < data.lessons.length ? () => setChapter(chapter + 1) : undefined}
      />
    </div>
  );
}

export function LabScreen({ lab, openFinal = false }: { lab: LabListing; openFinal?: boolean }) {
  const locale = useLearningStore((s) => s.language);
  const account = useAccount();
  return (
    <section className="min-w-0 space-y-5">
      <PageHeading
        title={lab.title[locale]}
        subtitle={lab.summary[locale]}
        back="/courses"
        backLabel={LAB_COPY[locale].back}
      />
      {account.loading ? (
        <p role="status">{LAB_COPY[locale].loading}</p>
      ) : (
        <LabContents
          key={[lab.slug, locale, account.user?.id ?? 'guest', openFinal].join('/')}
          lab={lab}
          locale={locale}
          accountId={account.user?.id}
          openFinal={openFinal}
        />
      )}
    </section>
  );
}
