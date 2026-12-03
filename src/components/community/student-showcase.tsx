'use client';

import { useState } from 'react';
import { ExternalLink, Heart, Plus, Rocket, Sparkles } from 'lucide-react';
import type { InterfaceLocale } from '@/lib/locale';
import { sanitizeExternalUrl } from '@/lib/portfolio/portfolio-engine';

export type ShowcaseProject = {
  id: string;
  author: string;
  title: string;
  track: string;
  summary: string;
  stack: string[];
  url?: string;
  likes: number;
};

const SEED_PROJECTS: ShowcaseProject[] = [
  {
    id: 'seed-dushanbe-cafe',
    author: 'Алишер Н.',
    title: 'Dushanbe Coffee — Telegram Order Bot',
    track: 'Telegram Bots',
    summary: 'Боти қабули фармоиш барои қаҳвахона бо менюи inline ва огоҳии фаврӣ ба бариста.',
    stack: ['Node.js', 'grammY', 'SQLite'],
    likes: 18,
  },
  {
    id: 'seed-tajik-finance',
    author: 'Мадина С.',
    title: 'Smart Budget Tracker (React + Tailwind)',
    track: 'Frontend',
    summary: 'Ҳисобкунаки буҷети оилавӣ бо графикҳои моҳона ва режими оффлайн дар браузер.',
    stack: ['React', 'TypeScript', 'Tailwind'],
    likes: 24,
  },
  {
    id: 'seed-ai-shorts-kit',
    author: 'Фарҳод Р.',
    title: 'AI Kids Fables — YouTube Shorts Series',
    track: 'AI Video',
    summary: 'Силсилаи 5 мультфилми 45-сониягӣ бо қаҳрамони доимӣ, субтитр ва дубляжи тоҷикӣ.',
    stack: ['Storyboarding', 'Google Flow', 'CapCut'],
    likes: 31,
  },
];

const STORAGE_KEY = 'devatlas-student-showcase-v1';

const COPY: Record<
  InterfaceLocale,
  {
    heading: string;
    subtitle: string;
    addBtn: string;
    authorLabel: string;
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
    authorLabel: 'Номи шумо',
    titleLabel: 'Номи лоиҳа',
    stackLabel: 'Технологияҳо (бо вергул: React, SQL, Figma)',
    summaryLabel: 'Шарҳи кӯтоҳ: чӣ мекунад?',
    urlLabel: 'Линки GitHub ё Демо (ихтиёрӣ)',
    publish: 'Нашр дар Showcase',
    cancel: 'Бекор',
    openDemo: 'Кушодани лоиҳа',
  },
  ru: {
    heading: 'Витрина проектов студентов (Showcase)',
    subtitle: 'Реальные работы учеников DevAtlas. Опубликуйте свой проект, чтобы собрать обратную связь.',
    addBtn: '+ Добавить мой проект',
    authorLabel: 'Ваше имя',
    titleLabel: 'Название проекта',
    stackLabel: 'Стек (через запятую: React, SQL, Figma)',
    summaryLabel: 'Коротко: что делает проект?',
    urlLabel: 'Ссылка на GitHub или демо (необязательно)',
    publish: 'Опубликовать',
    cancel: 'Отмена',
    openDemo: 'Открыть проект',
  },
  en: {
    heading: 'Student Project Showcase',
    subtitle: 'Real projects built by DevAtlas learners. Publish your work to inspire others and build proof.',
    addBtn: '+ Submit My Project',
    authorLabel: 'Your name',
    titleLabel: 'Project title',
    stackLabel: 'Tech stack (comma-separated: React, SQL, Figma)',
    summaryLabel: 'Short summary',
    urlLabel: 'GitHub or live demo URL (optional)',
    publish: 'Publish to Showcase',
    cancel: 'Cancel',
    openDemo: 'Open project',
  },
  es: {
    heading: 'Galería de Proyectos (Showcase)',
    subtitle: 'Proyectos reales creados por estudiantes de DevAtlas. Publica el tuyo para compartirlo.',
    addBtn: '+ Publicar mi proyecto',
    authorLabel: 'Tu nombre',
    titleLabel: 'Nombre del proyecto',
    stackLabel: 'Tecnologías (separadas por coma)',
    summaryLabel: 'Resumen breve',
    urlLabel: 'Enlace GitHub o demo (opcional)',
    publish: 'Publicar',
    cancel: 'Cancelar',
    openDemo: 'Abrir proyecto',
  },
};

export function StudentShowcase({ locale }: { locale: InterfaceLocale }) {
  const copy = COPY[locale];
  const [projects, setProjects] = useState<ShowcaseProject[]>(() => {
    if (typeof window === 'undefined') return SEED_PROJECTS;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return SEED_PROJECTS;
      const saved = JSON.parse(raw) as ShowcaseProject[];
      if (Array.isArray(saved) && saved.length > 0) {
        return [...saved, ...SEED_PROJECTS];
      }
    } catch {
      /* ignore */
    }
    return SEED_PROJECTS;
  });
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [author, setAuthor] = useState('');
  const [title, setTitle] = useState('');
  const [stack, setStack] = useState('');
  const [summary, setSummary] = useState('');
  const [url, setUrl] = useState('');

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const item: ShowcaseProject = {
      id: `user-${Date.now()}`,
      author: author.trim() || 'DevAtlas Student',
      title: title.trim().slice(0, 80),
      track: 'Student Project',
      summary: summary.trim().slice(0, 240),
      stack: stack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5),
      url: sanitizeExternalUrl(url) || undefined,
      likes: 1,
    };
    setProjects((prev) => {
      const userOnly = [item, ...prev.filter((p) => p.id.startsWith('user-'))];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userOnly));
      } catch {
        /* ignore */
      }
      return [item, ...prev];
    });
    setTitle('');
    setStack('');
    setSummary('');
    setUrl('');
    setFormOpen(false);
  }

  function toggleLike(id: string) {
    const already = Boolean(likedIds[id]);
    setLikedIds((prev) => ({ ...prev, [id]: !already }));
    setProjects((prev) =>
      prev.map((item) => (item.id === id ? { ...item, likes: item.likes + (already ? -1 : 1) } : item)),
    );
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
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="button primary inline-flex items-center gap-1.5 text-xs"
        >
          <Plus size={14} aria-hidden="true" />
          {copy.addBtn}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-primary/30 bg-card p-5 sm:grid-cols-2"
        >
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {copy.authorLabel}
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            {copy.titleLabel}
            <input
              type="text"
              required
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
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
            />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="button primary text-xs">
              {copy.publish}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className="button subtle text-xs">
              {copy.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((project) => (
          <article
            key={project.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-[var(--depth-1)]"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <Sparkles size={13} aria-hidden="true" />
                  {project.track}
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

            <div className="flex items-center justify-between border-t border-border/60 pt-3">
              <button
                type="button"
                onClick={() => toggleLike(project.id)}
                className={
                  'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ' +
                  (likedIds[project.id]
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-600'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground')
                }
              >
                <Heart size={13} aria-hidden="true" />
                {project.likes}
              </button>
              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand no-underline hover:underline"
                >
                  {copy.openDemo}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
