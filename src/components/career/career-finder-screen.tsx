'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BrainCircuit,
  ChartNoAxesCombined,
  CheckCircle2,
  CodeXml,
  Compass,
  Network,
  Palette,
  PanelsTopLeft,
  Puzzle,
  Rocket,
  RotateCcw,
  Server,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Brand } from '@/components/layout/brand';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { CourseIcon } from '@/components/courses/course-icon';
import { CAREER_QUESTIONS, recommendCareerTrack } from '@/lib/career/career-finder';
import { pickStartingCourse, type PlacementLevel } from '@/lib/programs/career-bundles';
import { courseDisplayName } from '@/lib/catalog-copy';
import type { CourseId } from '@/lib/courses/ids';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

const COPY: Record<
  InterfaceLocale,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    stepOf: (step: number, total: number) => string;
    resultBadge: string;
    roadmapTitle: string;
    startFirst: string;
    viewPlans: string;
    restart: string;
    shareTelegram: string;
    backHome: string;
  }
> = {
  tg: {
    eyebrow: 'ТЕСТИ РОЙГОНИ 2-ДАҚИҚАӢ',
    title: 'Кадом касби IT ба шумо мувофиқ аст?',
    subtitle:
      'Ба 4 саволи сода ҷавоб диҳед — DevAtlas самти беҳтарин ва нақшаи қадам ба қадами курсҳоро бароятон месозад.',
    stepOf: (step, total) => `Саволи ${step} аз ${total}`,
    resultBadge: 'Самти беҳтарин барои шумо',
    roadmapTitle: 'Нақшаи омӯзиши шумо дар DevAtlas',
    startFirst: 'Оғози курси аввал (Ройгон)',
    viewPlans: 'Дидани тарифҳои Pro / Ultra',
    restart: 'Аз нав гузаштан',
    shareTelegram: 'Натиҷаро ба Telegram фирист',
    backHome: 'Бозгашт ба саҳифаи асосӣ',
  },
  ru: {
    eyebrow: 'БЕСПЛАТНЫЙ ТЕСТ НА 2 МИНУТЫ',
    title: 'Какая IT-профессия подходит именно вам?',
    subtitle:
      'Ответьте на 4 коротких вопроса — DevAtlas подберёт лучшее направление и пошаговый маршрут курсов.',
    stepOf: (step, total) => `Вопрос ${step} из ${total}`,
    resultBadge: 'Лучшее направление для вас',
    roadmapTitle: 'Ваш пошаговый план в DevAtlas',
    startFirst: 'Начать первый курс (бесплатно)',
    viewPlans: 'Посмотреть тарифы Pro / Ultra',
    restart: 'Пройти заново',
    shareTelegram: 'Поделиться в Telegram',
    backHome: 'На главную',
  },
  en: {
    eyebrow: 'FREE 2-MINUTE QUIZ',
    title: 'Which Tech Career Fits You Best?',
    subtitle:
      'Answer 4 quick questions and DevAtlas will build a personalized learning roadmap from our real courses.',
    stepOf: (step, total) => `Question ${step} of ${total}`,
    resultBadge: 'Best-fit track for you',
    roadmapTitle: 'Your DevAtlas Step-by-Step Roadmap',
    startFirst: 'Start first course free',
    viewPlans: 'Explore Pro & Ultra',
    restart: 'Retake quiz',
    shareTelegram: 'Share on Telegram',
    backHome: 'Back to home',
  },
};

const OPTION_ICONS: Record<string, LucideIcon> = {
  'web-ui': PanelsTopLeft,
  servers: Server,
  'ai-auto': BrainCircuit,
  'biz-growth': ChartNoAxesCombined,
  visual: Palette,
  'mobile-apps': Smartphone,
  puzzles: Puzzle,
  people: Users,
  zero: Rocket,
  'some-code': CodeXml,
  'tech-grow': ChartNoAxesCombined,
  'store-site': ShoppingBag,
  'api-bot': Network,
  'ai-assistant': Bot,
  'phone-app': Smartphone,
};

function courseHref(courseId: CourseId): string {
  return courseId === 'react' ? '/plan/1' : `/courses/${courseId}/home`;
}

export function CareerFinderScreen() {
  const locale = useLearningStore((s) => s.language);
  const copy = COPY[locale];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [placement, setPlacement] = useState<PlacementLevel>('zero');

  const finished = step >= CAREER_QUESTIONS.length;
  const currentQuestion = CAREER_QUESTIONS[step];
  const result = useMemo(() => recommendCareerTrack(answers), [answers]);

  function choose(questionId: string, optionId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    setStep((prev) => prev + 1);
  }

  function reset() {
    setAnswers({});
    setStep(0);
  }

  const shareUrl =
    typeof window === 'undefined' ? '/career-test' : `${window.location.origin}/career-test`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    `${result.title[locale]} — DevAtlas Career Finder`,
  )}`;

  return (
    <main className="career-finder min-h-[100dvh] px-4 py-6 text-foreground sm:px-8">
      <header className="glass-panel mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-5 py-2">
        <Brand variant="public" />
        <Link href="/" aria-label={copy.backHome} className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm">
          <ArrowLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{copy.backHome}</span>
        </Link>
        <ThemeToggle />
      </header>
      <div className="mx-auto mt-8 max-w-4xl sm:mt-14">
        {!finished && currentQuestion ? (
          <>
            <div className="mb-8 text-center">
              <p className="workspace-selected inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold">
                <Compass size={14} aria-hidden="true" />
                {copy.eyebrow}
              </p>
              <h1 className="career-headline mt-4 text-balance">{copy.title}</h1>
              <p className="mt-3 text-sm text-muted-foreground">{copy.subtitle}</p>
            </div>

            <div className="glass-panel space-y-5 p-4 sm:space-y-7 sm:p-7">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{copy.stepOf(step + 1, CAREER_QUESTIONS.length)}</span>
                  <span className="font-mono">
                    {Math.round(((step + 1) / CAREER_QUESTIONS.length) * 100)}%
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="career-progress h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
                    style={{ width: `${((step + 1) / CAREER_QUESTIONS.length) * 100}%` }}
                  />
                </div>
              </div>

              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                {currentQuestion.question[locale]}
              </h2>

              <div className="grid gap-4 md:grid-cols-2">
                {currentQuestion.options.map((option, index) => {
                  const Icon = OPTION_ICONS[option.id] ?? Compass;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => choose(currentQuestion.id, option.id)}
                      className="career-option"
                    >
                      <Icon size={44} strokeWidth={1.5} aria-hidden="true" />
                      <span>{option.label[locale]}</span>
                      <span aria-hidden="true" className="career-number">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <ArrowRight
                        size={17}
                        aria-hidden="true"
                        className="shrink-0 self-end text-muted-foreground"
                      />
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-center gap-2" aria-hidden="true">
                {CAREER_QUESTIONS.map((question, index) => (
                  <span
                    key={question.id}
                    className={`size-2.5 rounded-full ${step === index ? 'bg-[var(--gold)]' : 'bg-muted-foreground/35'}`}
                  />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="glass-panel space-y-6 p-5 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
              <Sparkles size={14} aria-hidden="true" />
              {copy.resultBadge}
            </span>

            <div>
              <h1 className="career-headline">{result.title[locale]}</h1>
              <p className="mt-2.5 mb-0 text-sm leading-6 text-muted-foreground">
                {result.summary[locale]}
              </p>
              <p className="mt-2 mb-0 text-xs font-medium text-brand">
                {result.firstIncomeHint[locale]}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
              <h2 className="m-0 text-sm font-semibold text-foreground">{copy.roadmapTitle}</h2>
              <ol className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2">
                {result.roadmap.map((courseId, index) => (
                  <li key={courseId}>
                    <Link
                      href={courseHref(courseId)}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 text-foreground no-underline transition-colors hover:border-primary/50"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft font-mono text-xs font-bold text-brand">
                        {index + 1}
                      </span>
                      <CourseIcon courseId={courseId} size={24} />
                      <span className="truncate text-sm font-semibold">
                        {courseDisplayName(courseId, locale)}
                      </span>
                      <CheckCircle2
                        size={15}
                        className="ml-auto shrink-0 text-emerald-400/70"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-4">
              <p className="m-0 text-xs font-semibold text-muted-foreground">
                {
                  (
                    {
                      tg: 'Сатҳи ҳозираи шумо (Placement):',
                      ru: 'Ваш текущий уровень (Placement):',
                      en: 'Your current experience level (Placement):',
                    } as Record<InterfaceLocale, string>
                  )[locale]
                }
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['zero', { tg: 'Аз 0 (Навкор)', ru: 'С нуля', en: 'Complete Beginner' }],
                    ['basics', { tg: 'Асосҳоро медонам', ru: 'Знаю базу', en: 'Know the basics' }],
                    ['projects', { tg: 'Лоиҳа сохтаам', ru: 'Есть проекты', en: 'Built projects' }],
                  ] as const
                ).map(([level, labels]) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPlacement(level)}
                    aria-pressed={placement === level}
                    className={
                      'rounded-xl border px-3 py-1.5 text-xs font-semibold transition ' +
                      (placement === level
                        ? 'workspace-selected'
                        : 'border-border bg-muted/50 text-muted-foreground hover:bg-muted')
                    }
                  >
                    {labels[locale]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href={courseHref(pickStartingCourse(result.roadmap, placement))}
                className="button primary"
              >
                {copy.startFirst} (
                {courseDisplayName(pickStartingCourse(result.roadmap, placement), locale)})
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/programs" className="button subtle">
                {copy.viewPlans}
              </Link>
              <a href={telegramHref} target="_blank" rel="noreferrer" className="button subtle">
                <Share2 size={15} aria-hidden="true" />
                {copy.shareTelegram}
              </a>
              <button type="button" onClick={reset} className="button subtle">
                <RotateCcw size={15} aria-hidden="true" />
                {copy.restart}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
