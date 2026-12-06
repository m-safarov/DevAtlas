'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Plus, Rocket, Sparkles } from 'lucide-react';
import type { InterfaceLocale } from '@/lib/locale';
import { githubRepositoryUrl } from '@/lib/community/showcase';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';

export type ShowcaseProject = {
  id: string;
  author: string;
  title: string;
  track?: string;
  summary: string;
  stack: string[];
  url?: string;
};

const SEED_PROJECTS: ShowcaseProject[] = [
  {
    id: 'seed-dushanbe-cafe',
    author: 'Алишер Н.',
    title: 'Dushanbe Coffee — Telegram Order Bot',
    track: 'Telegram Bots',
    summary: 'Боти қабули фармоиш барои қаҳвахона бо менюи inline ва огоҳии фаврӣ ба бариста.',
    stack: ['Node.js', 'grammY', 'SQLite'],
  },
  {
    id: 'seed-tajik-finance',
    author: 'Мадина С.',
    title: 'Smart Budget Tracker (React + Tailwind)',
    track: 'Frontend',
    summary: 'Ҳисобкунаки буҷети оилавӣ бо графикҳои моҳона ва режими оффлайн дар браузер.',
    stack: ['React', 'TypeScript', 'Tailwind'],
  },
  {
    id: 'seed-ai-shorts-kit',
    author: 'Фарҳод Р.',
    title: 'AI Kids Fables — YouTube Shorts Series',
    track: 'AI Video',
    summary: 'Силсилаи 5 мультфилми 45-сониягӣ бо қаҳрамони доимӣ, субтитр ва дубляжи тоҷикӣ.',
    stack: ['Storyboarding', 'Google Flow', 'CapCut'],
  },
];

const COPY: Record<
  InterfaceLocale,
  {
    heading: string;
    subtitle: string;
    addBtn: string;
    titleLabel: string;
    stackLabel: string;
    summaryLabel: string;
    urlLabel: string;
    publish: string;
    cancel: string;
    openDemo: string;
  }
> = {
  tg: {
    heading: 'Намоишгоҳи корҳои донишҷӯён (Showcase)',
    subtitle: 'Лоиҳаҳои воқеии шогирдони DevAtlas. Кори худро илова кунед, то дигарон бинанд ва баҳо диҳанд.',
    addBtn: '+ Иловаи лоиҳаи ман',
    titleLabel: 'Номи лоиҳа',
    stackLabel: 'Технологияҳо (бо вергул: React, SQL, Figma)',
    summaryLabel: 'Шарҳи кӯтоҳ: чӣ мекунад?',
    urlLabel: 'Репозитории GitHub (ихтиёрӣ)',
    publish: 'Нашр дар Showcase',
    cancel: 'Бекор',
    openDemo: 'Кушодани лоиҳа',
  },
  ru: {
    heading: 'Витрина проектов студентов (Showcase)',
    subtitle: 'Реальные работы учеников DevAtlas. Опубликуйте свой проект, чтобы собрать обратную связь.',
    addBtn: '+ Добавить мой проект',
    titleLabel: 'Название проекта',
    stackLabel: 'Стек (через запятую: React, SQL, Figma)',
    summaryLabel: 'Коротко: что делает проект?',
    urlLabel: 'Репозиторий GitHub (необязательно)',
    publish: 'Опубликовать',
    cancel: 'Отмена',
    openDemo: 'Открыть проект',
  },
  en: {
    heading: 'Student Project Showcase',
    subtitle: 'Real projects built by DevAtlas learners. Publish your work to inspire others and build proof.',
    addBtn: '+ Submit My Project',
    titleLabel: 'Project title',
    stackLabel: 'Tech stack (comma-separated: React, SQL, Figma)',
    summaryLabel: 'Short summary',
    urlLabel: 'GitHub repository (optional)',
    publish: 'Publish to Showcase',
    cancel: 'Cancel',
    openDemo: 'Open project',
  },
  es: {
    heading: 'Galería de Proyectos (Showcase)',
    subtitle: 'Proyectos reales creados por estudiantes de DevAtlas. Publica el tuyo para compartirlo.',
    addBtn: '+ Publicar mi proyecto',
    titleLabel: 'Nombre del proyecto',
    stackLabel: 'Tecnologías (separadas por coma)',
    summaryLabel: 'Resumen breve',
    urlLabel: 'Repositorio GitHub (opcional)',
    publish: 'Publicar',
    cancel: 'Cancelar',
    openDemo: 'Abrir proyecto',
  },
};

const statusCopy = {
  tg: { login: 'Барои нашр ворид шавед.', loading: 'Лоиҳаҳо бор мешаванд…', load: 'Боркунӣ муяссар нашуд.', save: 'Лоиҳа нашр нашуд. Аз нав кӯшиш кунед.', url: 'Пайванди HTTPS-и репозитории GitHub-ро ворид кунед.', samples: 'Намунаҳои лоиҳа', retry: 'Аз нав', saved: 'Лоиҳа нашр шуд.' },
  ru: { login: 'Войдите, чтобы опубликовать проект.', loading: 'Загружаем проекты…', load: 'Не удалось загрузить проекты.', save: 'Проект не опубликован. Попробуйте ещё раз.', url: 'Введите HTTPS-ссылку на репозиторий GitHub.', samples: 'Примеры проектов', retry: 'Повторить', saved: 'Проект опубликован.' },
  en: { login: 'Sign in to publish a project.', loading: 'Loading projects…', load: 'Could not load projects.', save: 'Project was not published. Try again.', url: 'Enter an HTTPS GitHub repository link.', samples: 'Example projects', retry: 'Retry', saved: 'Project published.' },
  es: { login: 'Inicia sesión para publicar un proyecto.', loading: 'Cargando proyectos…', load: 'No se pudieron cargar los proyectos.', save: 'No se publicó el proyecto. Inténtalo de nuevo.', url: 'Introduce un enlace HTTPS a un repositorio de GitHub.', samples: 'Proyectos de ejemplo', retry: 'Reintentar', saved: 'Proyecto publicado.' },
};

async function requestShowcase(userId: string, init: RequestInit = {}) {
  const client = getSupabaseBrowserClient();
  const result = client && await getSessionWithTimeout(client);
  const session = result?.data.session;
  if (!session || session.user.id !== userId) throw new Error('authentication_required');
  const response = await fetch('/api/community/showcase', {
    ...init,
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: init.signal || AbortSignal.timeout(12_000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'service_unavailable');
  return data;
}

export function StudentShowcase({ locale, userId }: { locale: InterfaceLocale; userId?: string }) {
  const copy = COPY[locale];
  const labels = statusCopy[locale];
  const [projects, setProjects] = useState<ShowcaseProject[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [stack, setStack] = useState('');
  const [summary, setSummary] = useState('');
  const [url, setUrl] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<'save' | 'url' | 'saved' | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    requestShowcase(userId, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) })
      .then((data: { projects: ShowcaseProject[] }) => {
        if (!controller.signal.aborted) setProjects((current) => [
          ...current.filter((item) => !data.projects.some((project) => project.id === item.id)),
          ...data.projects,
        ]);
      })
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId, attempt]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!userId || sending) return;
    if (url.trim() && !githubRepositoryUrl(url)) {
      setFeedback('url');
      return;
    }
    setSending(true);
    setFeedback(null);
    try {
      const data = await requestShowcase(userId, {
        method: 'POST',
        body: JSON.stringify({
          title, summary, url, stack: [...new Set(stack.split(',').map((tag) => tag.trim()).filter(Boolean))].slice(0, 5),
        }),
      });
      setProjects((current) => [data.project, ...current.filter((item) => item.id !== data.project.id)]);
      setTitle('');
      setStack('');
      setSummary('');
      setUrl('');
      setFormOpen(false);
      setFeedback('saved');
    } catch (error) {
      setFeedback(error instanceof Error && error.message === 'invalid_repository' ? 'url' : 'save');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
        <div>
          <h2 className="m-0 flex items-center gap-2 text-lg font-semibold text-foreground">
            <Rocket size={18} className="text-primary" aria-hidden="true" />
            {copy.heading}
          </h2>
          <p className="m-0 mt-1 text-xs text-muted-foreground">{copy.subtitle}</p>
        </div>
        {userId && <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="button primary inline-flex items-center gap-1.5 text-xs"
        >
          <Plus size={14} aria-hidden="true" />
          {copy.addBtn}
        </button>}
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-primary/30 bg-card p-5 sm:grid-cols-2"
        >
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {copy.titleLabel}
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {copy.stackLabel}
            <input
              type="text"
              value={stack}
              onChange={(e) => setStack(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {copy.urlLabel}
            <input
              type="url"
              maxLength={240}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
            {copy.summaryLabel}
            <textarea
              rows={2}
              required
              maxLength={240}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={sending} className="button primary text-xs">
              {copy.publish}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className="button subtle text-xs">
              {copy.cancel}
            </button>
          </div>
        </form>
      )}

      {!userId && <p>{labels.login}</p>}
      {loading && <p role="status">{labels.loading}</p>}
      {loadFailed && <p role="alert">{labels.load}{' '}
        <button className="button subtle" onClick={() => { setLoadFailed(false); setLoading(true); retry((v) => v + 1); }}>
          {labels.retry}
        </button>
      </p>}
      {feedback && <p role={feedback === 'saved' ? 'status' : 'alert'}>{labels[feedback]}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {[...projects, ...SEED_PROJECTS].map((project) => (
          <article
            key={project.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-[var(--depth-1)]"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  {project.track && <><Sparkles size={13} aria-hidden="true" />
                  {labels.samples} · {project.track}</>}
                </span>
                <span>{project.author}</span>
              </div>
              <h3 className="m-0 text-base font-semibold text-foreground">{project.title}</h3>
              <p className="m-0 text-xs leading-relaxed text-muted-foreground">{project.summary}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {project.stack.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {project.url && githubRepositoryUrl(project.url) && (
              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <a
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand no-underline hover:underline"
                >
                  {copy.openDemo}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
