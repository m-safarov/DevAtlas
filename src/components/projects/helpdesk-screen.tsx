'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Download, LockKeyhole } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { PageHeading } from '@/components/learning/page-heading';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import {
  fetchHelpdesk,
  HelpdeskRequestError,
  type ChapterEvidence,
  type HelpdeskChapter,
  type HelpdeskWorkspace,
  type PublicHelpdeskChapter,
  type SavedEvidence,
} from '@/lib/projects/helpdesk-client';
import { HELPDESK_COPY, HELPDESK_PATH } from '@/lib/projects/helpdesk-copy';
import { useLearningStore } from '@/stores/learning-store';

type Copy = (typeof HELPDESK_COPY)['en'];
type Lesson = Omit<HelpdeskChapter, 'hint'>;
type Chapter = {
  id: string;
  title: string;
  lab: boolean;
  lesson?: Lesson;
  minutes?: number;
};
type WorkspaceResult = {
  locale: ActiveInterfaceLocale;
  attempt: number;
  workspace?: HelpdeskWorkspace;
  error?: number;
};

function chapterPath(id: string) {
  return `${HELPDESK_PATH}?chapter=${encodeURIComponent(id)}`;
}

function EvidenceForm({
  copy,
  lesson,
  value,
  onChange,
  save,
}: {
  copy: Copy;
  lesson: Lesson;
  value: ChapterEvidence;
  onChange: (value: ChapterEvidence) => void;
  save: (value: ChapterEvidence) => Promise<void>;
}) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'invalid' | 'error'>('idle');

  function edit(update: Partial<ChapterEvidence>) {
    setStatus('idle');
    onChange({ ...value, ...update });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('saving');
    try {
      await save(value);
      setStatus('saved');
    } catch (error) {
      setStatus(
        error instanceof HelpdeskRequestError && error.status === 400 ? 'invalid' : 'error',
      );
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <h3 className="m-0 text-lg font-semibold">{copy.checklist}</h3>
      <fieldset disabled={status === 'saving'} className="m-0 min-w-0 space-y-3 border-0 p-0">
        <legend className="sr-only">{copy.checklist}</legend>
        {lesson.checks.map((check, index) => (
          <label key={check} className="flex cursor-pointer items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              className="mt-1.5 shrink-0 accent-primary"
              checked={value.checks.includes(index)}
              onChange={(event) =>
                edit({
                  checks: event.target.checked
                    ? [...value.checks, index]
                    : value.checks.filter((saved) => saved !== index),
                })
              }
            />
            {check}
          </label>
        ))}
        <div className="space-y-3 border-t border-border pt-4">
          <h3 className="m-0 text-base font-semibold">{copy.evidence}</h3>
          <p className="m-0 text-sm text-muted-foreground">{copy.evidenceHelp}</p>
          <label className="block text-sm font-medium">
            {copy.evidenceLink}
            <input
              type="url"
              value={value.url}
              maxLength={2048}
              placeholder="https://"
              className="mt-1.5 block w-full rounded-lg border border-border bg-background px-3 py-2"
              onChange={(event) => edit({ url: event.target.value })}
            />
          </label>
          <label className="block text-sm font-medium">
            {copy.notes}
            <textarea
              value={value.notes}
              maxLength={1500}
              rows={4}
              className="mt-1.5 block w-full rounded-lg border border-border bg-background px-3 py-2"
              onChange={(event) => edit({ notes: event.target.value })}
            />
          </label>
          <button type="submit" className="button primary" disabled={status === 'saving'}>
            {status === 'saving' ? copy.saving : copy.save}
          </button>
        </div>
      </fieldset>
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {status === 'saved'
          ? copy.saved
          : status === 'invalid'
            ? copy.invalid
            : status === 'error'
              ? copy.unavailable
              : ''}
      </p>
    </form>
  );
}

function PlanAccess({
  copy,
  signedIn,
  lab,
  chapterId,
}: {
  copy: Copy;
  signedIn: boolean;
  lab: boolean;
  chapterId: string;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-background p-4">
      <p className="m-0 text-sm text-muted-foreground">{lab ? copy.ultraNotice : copy.proNotice}</p>
      <Link
        className="button subtle text-sm no-underline"
        href={signedIn ? '/plans' : `/login?next=${encodeURIComponent(chapterPath(chapterId))}`}
      >
        {signedIn ? copy.plans : copy.signIn}
      </Link>
    </div>
  );
}

function downloadDossier(copy: Copy, chapters: Chapter[], evidence: SavedEvidence[]) {
  const markdown = [`# Helpdesk — ${copy.portfolio}`, '', copy.selfReview];
  for (const chapter of chapters) {
    const saved = evidence.find((entry) => entry.chapterId === chapter.id);
    if (!saved || !chapter.lesson) continue;
    markdown.push('', `## ${chapter.title}`, '');
    if (saved.url) markdown.push(`<${saved.url}>`, '');
    chapter.lesson.checks.forEach((check, index) => {
      markdown.push(`- [${saved.checks.includes(index) ? 'x' : ' '}] ${check}`);
    });
    if (saved.notes) markdown.push('', ...saved.notes.split(/\r?\n/).map((line) => `    ${line}`));
  }

  const url = URL.createObjectURL(
    new Blob([markdown.join('\n') + '\n'], {
      type: 'text/markdown;charset=utf-8',
    }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'helpdesk-release-dossier.md';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ChapterWorkspace({
  locale,
  accountId,
  publicChapters,
  initialChapter,
}: {
  locale: ActiveInterfaceLocale;
  accountId?: string;
  publicChapters: PublicHelpdeskChapter[];
  initialChapter?: string;
}) {
  const copy = HELPDESK_COPY[locale];
  const router = useRouter();
  const [result, setResult] = useState<WorkspaceResult>();
  const [attempt, setAttempt] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, ChapterEvidence>>({});

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    fetchHelpdesk<HelpdeskWorkspace>(locale, accountId).then(
      (workspace) => {
        if (active) setResult({ locale, attempt, workspace });
      },
      (error: unknown) => {
        if (active)
          setResult({
            locale,
            attempt,
            error: error instanceof HelpdeskRequestError ? error.status : 503,
          });
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, locale, accountId]);

  const current = result?.locale === locale && result.attempt === attempt ? result : undefined;
  const workspace = current?.workspace;
  const pending = !!accountId && !current;
  const failed = !!current?.error && current.error !== 401 && current.error !== 403;
  const chapters: Chapter[] = publicChapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.content[locale].title,
    lesson: chapter.content[locale],
    minutes: chapter.minutes,
    lab: false,
  }));
  for (const [id, title] of [
    ['slow-queue', copy.slowQueue],
    ['delivery-incident', copy.deliveryIncident],
  ]) {
    const unlocked = workspace?.chapters.find((chapter) => chapter.id === id);
    chapters.push({
      id,
      title: unlocked?.content?.title ?? title,
      lab: true,
      lesson: unlocked?.content,
      minutes: unlocked?.minutes,
    });
  }

  const selected = chapters.find((chapter) => chapter.id === initialChapter) ?? chapters[0];
  const lesson = selected.lesson;
  const paid = workspace?.chapters.find((chapter) => chapter.id === selected.id);
  const saved = workspace?.evidence.find((entry) => entry.chapterId === selected.id);
  const value = drafts[selected.id] ??
    saved ?? { chapterId: selected.id, checks: [], url: '', notes: '' };
  const next = chapters[chapters.indexOf(selected) + 1];
  const checkedCount = chapters.filter(isChecked).length;
  const availableCount = chapters.filter((chapter) => chapter.lesson).length;

  function isChecked(chapter: Chapter) {
    const evidence = workspace?.evidence.find((entry) => entry.chapterId === chapter.id);
    return (
      !!chapter.lesson?.checks.length &&
      chapter.lesson.checks.every((_, index) => evidence?.checks.includes(index))
    );
  }

  async function save(evidence: ChapterEvidence) {
    try {
      const { evidence: updated } = await fetchHelpdesk<{ evidence: SavedEvidence }>(
        locale,
        accountId,
        {
          chapterId: evidence.chapterId,
          checks: evidence.checks,
          url: evidence.url,
          notes: evidence.notes,
        },
      );
      setResult((previous) =>
        previous?.workspace
          ? {
              ...previous,
              workspace: {
                ...previous.workspace,
                evidence: [
                  ...previous.workspace.evidence.filter(
                    (entry) => entry.chapterId !== updated.chapterId,
                  ),
                  updated,
                ],
              },
            }
          : previous,
      );
      setDrafts((previous) => {
        if (previous[evidence.chapterId] !== evidence) return previous;
        const nextDrafts = { ...previous };
        delete nextDrafts[evidence.chapterId];
        return nextDrafts;
      });
    } catch (error) {
      if (error instanceof HelpdeskRequestError && [401, 403].includes(error.status)) {
        setResult({ locale, attempt, error: error.status });
      }
      throw error;
    }
  }

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(13rem,16rem)_minmax(0,1fr)]">
      <div className="min-w-0">
        <label className="block text-sm font-semibold lg:hidden">
          {copy.chapters}
          <select
            value={selected.id}
            onChange={(event) => router.push(chapterPath(event.target.value), { scroll: false })}
            className="mt-2 block w-full rounded-lg border border-border bg-card px-3 py-2"
          >
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.title}
                {chapter.lab && !chapter.lesson ? ` (${copy.locked})` : ''}
              </option>
            ))}
          </select>
        </label>
        <nav
          aria-label={copy.chapters}
          className="hidden rounded-xl border border-border bg-card p-2 lg:block"
        >
          {([false, true] as const).map((lab) => (
            <div key={String(lab)} className="px-1 py-2">
              <h2 className="m-0 px-2 pb-2 text-sm font-semibold">
                {lab ? copy.operations : copy.core}
              </h2>
              <ul className="m-0 list-none space-y-1 p-0">
                {chapters
                  .filter((chapter) => chapter.lab === lab)
                  .map((chapter) => (
                    <li key={chapter.id}>
                      <Link
                        href={chapterPath(chapter.id)}
                        prefetch={false}
                        scroll={false}
                        aria-current={chapter.id === selected.id ? 'page' : undefined}
                        className="flex items-start gap-2 rounded-lg px-2 py-2 text-sm text-foreground no-underline hover:bg-primary-soft aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold"
                      >
                        {isChecked(chapter) ? (
                          <Check
                            size={14}
                            className="mt-0.5 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                        ) : chapter.lab && !chapter.lesson ? (
                          <LockKeyhole
                            size={14}
                            className="mt-0.5 shrink-0"
                            aria-label={copy.locked}
                          />
                        ) : null}
                        {chapter.title}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>
        {workspace && (
          <div className="mt-4 space-y-2">
            <label
              htmlFor="helpdesk-progress"
              className="flex items-center justify-between gap-2 text-sm"
            >
              {copy.progress}
              <span>
                {checkedCount}/{availableCount}
              </span>
            </label>
            <progress
              id="helpdesk-progress"
              value={checkedCount}
              max={availableCount}
              className="block h-2 w-full accent-primary"
            />
          </div>
        )}
      </div>
      <article className="min-w-0 space-y-5 rounded-xl border border-border bg-card p-4 sm:p-7 [overflow-wrap:anywhere]">
        <div className="space-y-2 border-b border-border pb-4">
          <p className="m-0 text-sm font-medium text-brand">
            {selected.lab ? copy.operations : copy.core}
            {selected.minutes && ` · ${selected.minutes} ${copy.minutes}`}
          </p>
          <h2 className="m-0 text-2xl font-bold">{selected.title}</h2>
          {lesson && <p className="m-0 max-w-prose text-muted-foreground">{lesson.outcome}</p>}
        </div>
        {lesson?.sections.map((section) => (
          <section className="max-w-prose" key={section.title}>
            <h3 className="m-0 mb-2 text-lg font-semibold">{section.title}</h3>
            <p className="m-0 whitespace-pre-line text-sm leading-7 text-foreground">
              {section.body}
            </p>
          </section>
        ))}
        {lesson && !paid && (
          <section className="rounded-xl border border-border bg-background p-4">
            <h3 className="m-0 mb-3 text-lg font-semibold">{copy.checklist}</h3>
            <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-6">
              {lesson.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
          </section>
        )}
        {paid && lesson && (
          <>
            <details className="rounded-xl border border-border bg-background p-4">
              <summary className="cursor-pointer font-semibold">{copy.hints}</summary>
              <p className="mt-3 text-sm leading-6">{paid.hint}</p>
              <p className="mb-2 break-all font-mono text-xs text-muted-foreground">
                {paid.example.file}
              </p>
              <pre className="m-0 overflow-x-auto rounded-lg border border-border bg-card p-3 text-xs leading-6">
                <code>{paid.example.code}</code>
              </pre>
            </details>
            <EvidenceForm
              key={selected.id}
              copy={copy}
              lesson={lesson}
              value={value}
              onChange={(draft) =>
                setDrafts((previous) => ({ ...previous, [draft.chapterId]: draft }))
              }
              save={save}
            />
          </>
        )}
        {pending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {copy.loading}
          </p>
        ) : failed ? (
          <div className="space-y-2">
            <p role="status" className="m-0 text-sm text-muted-foreground">
              {copy.unavailable}
            </p>
            <button
              type="button"
              className="button subtle"
              onClick={() => setAttempt((old) => old + 1)}
            >
              {copy.retry}
            </button>
          </div>
        ) : (
          !paid && (
            <PlanAccess
              copy={copy}
              signedIn={!!accountId && current?.error !== 401}
              lab={selected.lab}
              chapterId={selected.id}
            />
          )
        )}
        {workspace?.plan === 'ultra' && (
          <section className="space-y-2 border-t border-border pt-4">
            <p className="m-0 text-sm text-muted-foreground">{copy.portfolioHelp}</p>
            <button
              type="button"
              className="button subtle inline-flex items-center gap-2"
              disabled={!workspace.evidence.length}
              onClick={() => downloadDossier(copy, chapters, workspace.evidence)}
            >
              <Download size={16} aria-hidden="true" />
              <span className="min-w-0 whitespace-normal">{copy.portfolio}</span>
            </button>
          </section>
        )}
        {next && (
          <Link
            href={chapterPath(next.id)}
            prefetch={false}
            className="button subtle inline-flex max-w-full items-center gap-2 whitespace-normal text-left no-underline"
          >
            <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
              {copy.next} · {next.title}
            </span>
          </Link>
        )}
      </article>
    </div>
  );
}

export function HelpdeskScreen({
  publicChapters,
  initialChapter,
}: {
  publicChapters: PublicHelpdeskChapter[];
  initialChapter?: string;
}) {
  const locale = useLearningStore((state) => state.language);
  const copy = HELPDESK_COPY[locale];
  const { user, loading } = useAccount();
  const account = loading ? null : user;

  return (
    <section className="min-w-0 space-y-6">
      <PageHeading
        title={copy.name}
        subtitle={copy.description}
        back="/courses"
        backLabel={copy.back}
      >
        <a
          href={`${HELPDESK_PATH}/starter`}
          className="button primary inline-flex items-center gap-2 no-underline"
          download
        >
          <Download size={16} aria-hidden="true" />
          <span className="min-w-0 whitespace-normal">{copy.starter}</span>
        </a>
      </PageHeading>
      <ChapterWorkspace
        key={account?.id ?? 'guest'}
        locale={locale}
        accountId={account?.id}
        publicChapters={publicChapters}
        initialChapter={initialChapter}
      />
    </section>
  );
}
