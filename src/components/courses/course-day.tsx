'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole } from 'lucide-react';
import type { CourseProgress } from '@/lib/account/progress';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { courseSectionHref } from '@/lib/courses/links';
import type { CourseDayItem, CoursePlanDay, CoursePlanLesson } from '@/lib/courses/plan';
import { blockingCourseDay, dayExamInterview, isInterviewDay } from '@/lib/courses/strict-attempt';
import { courseText, type CourseLesson } from '@/lib/courses/schema';
import { COPY } from '@/lib/i18n';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { cn } from '@/lib/utils';
import { useLearningStore } from '@/stores/learning-store';
import { LearnStep } from './lesson-flow-steps';
import { PRACTICE_LOCK_COPY } from './practice-lock';
import { BookmarkButton } from '@/components/learning/bookmark-button';
import { PaidLessonFormat } from '@/components/learning/paid-lesson-presentation';
import { LessonAudioPlayer } from './lesson-audio-player';
import { usePracticeAccess } from './use-practice-access';
import { useMembershipStatus } from './use-membership-status';
import type { PracticeAccess } from '@/lib/billing/practice-access';
import { LoadingState } from '@/components/learning/loading-state';
import { DAY_COPY } from './course-day-copy';

function DaySectionLoading() {
  const language = useLearningStore((state) => state.language);
  return <LoadingState label={COPY[language].loading} />;
}

const PracticeStep = dynamic(() => import('./lesson-practice-step').then((module) => module.PracticeStep), {
  loading: DaySectionLoading,
});
const DayExam = dynamic(() => import('./day-exam').then((module) => module.DayExam), {
  loading: DaySectionLoading,
});

function subscribeHash(notify: () => void) {
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
  };
}

function DayStrip({
  courseId,
  section,
  days,
  selectedDay,
  confirmed,
}: {
  courseId: ImportedCourseId;
  section: string;
  days: CourseDayItem<CoursePlanLesson>[];
  selectedDay: number;
  confirmed: readonly string[];
}) {
  const language = useLearningStore((state) => state.language);
  const copy = COPY[language];
  const ui = LEARNING_UI_COPY[language];
  const strip = useRef<HTMLElement>(null);
  const [blockedDay, setBlockedDay] = useState<number | null>(null);

  // Keep the selected day in the middle of the scrollable strip.
  useEffect(() => {
    const element = strip.current;
    const selected = element?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!element || !selected) return;
    const parent = element.getBoundingClientRect();
    const child = selected.getBoundingClientRect();
    element.scrollLeft += child.left - parent.left - (parent.width - child.width) / 2;
  }, [selectedDay, section]);

  return (
    <>
      <nav
        className="day-strip mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-2 shadow-[var(--depth-1)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={strip}
        aria-label={ui.chooseDay}
      >
        {days.map((entry) => {
          const blocker = blockingCourseDay(days, entry.day, confirmed);
          if (blocker)
            return (
              <button
                type="button"
                key={entry.day}
                aria-label={`${ui.day} ${entry.day} · ${DAY_COPY[language].blocked(blocker.day)}`}
                className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold tabular-nums text-muted-foreground hover:bg-muted"
                onClick={() => setBlockedDay(blocker.day)}
              >
                {entry.day}
                <LockKeyhole size={12} aria-hidden="true" />
              </button>
            );
          return (
            <Link
              prefetch={false}
              key={entry.day}
              href={courseSectionHref(courseId, section, entry.day)}
              transitionTypes={[entry.day < selectedDay ? 'nav-back' : 'nav-forward']}
              aria-current={selectedDay === entry.day ? 'step' : undefined}
              aria-label={`${ui.day} ${entry.day}${entry.status === 'done' ? ` · ${copy.completed}` : ''}`}
              className={cn(
                'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold tabular-nums no-underline transition-colors duration-200',
                selectedDay === entry.day
                  ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_-6px_rgba(79,70,229,0.65)]'
                  : entry.status === 'done'
                    ? 'bg-success-soft text-success hover:bg-success-soft/75'
                    : entry.status === 'current'
                      ? 'text-brand ring-1 ring-primary/50 hover:bg-muted'
                      : 'text-foreground hover:bg-muted',
              )}
            >
              {entry.day}
              {entry.status === 'done' && <CheckCircle2 size={12} aria-hidden="true" />}
            </Link>
          );
        })}
      </nav>
      {blockedDay !== null && (
        <p role="status" className="mb-4 rounded-xl border border-border bg-card p-3 text-sm">
          {DAY_COPY[language].blocked(blockedDay)}
        </p>
      )}
    </>
  );
}

export function CourseDay({
  courseId,
  section,
  plan,
  days,
  day,
  lesson,
  progress,
  practiceAccess: accessOverride,
  loadingLesson = false,
}: {
  courseId: ImportedCourseId;
  section: string;
  plan: CoursePlanDay<CoursePlanLesson>[];
  days: CourseDayItem<CoursePlanLesson>[];
  day: number;
  lesson: CourseLesson | undefined;
  progress: CourseProgress;
  practiceAccess?: PracticeAccess;
  loadingLesson?: boolean;
}) {
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const ui = LEARNING_UI_COPY[language];
  const text = (value: CourseLesson['title']) => courseText(value, contentLanguage);
  const testsPage = ['answers', 'tests', 'interview'].includes(section);
  const stripSection = testsPage ? 'answers' : 'home';
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => '',
  );
  const [tabOverride, setTab] = useState<{ hash: string; tab: 'learn' | 'practice' } | null>(null);
  if (tabOverride && tabOverride.hash !== hash) setTab(null);
  const manualTab = tabOverride?.hash === hash ? tabOverride.tab : null;
  const practiceAnchor = hash === '#day-practice';
  const tab = manualTab ?? (section === 'practice' || practiceAnchor ? 'practice' : 'learn');
  const labels = DAY_COPY[language];

  // A practice load failure must not block working on the lesson and quiz.
  const accountPracticeAccess = usePracticeAccess();
  const { active: presentationAllowed } = useMembershipStatus();
  const practiceAccess = accessOverride ?? accountPracticeAccess;
  const studied = !!lesson && progress.completedTopics.includes(lesson.id);
  const practiced =
    !!lesson && (!lesson.practice || progress.completedPractice.includes(lesson.id));
  const blocker = blockingCourseDay(days, day, progress.confirmedDays);
  const item = plan.find((entry) => entry.day === day);
  const lessonAnchor = !blocker && !loadingLesson && item && lesson && hash === '#' + lesson.id;
  const article = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!lessonAnchor) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === hash) article.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, lessonAnchor]);
  const lockedPractice =
    practiceAccess === 'locked' && Boolean(lesson?.practice || lesson?.practiceAvailable);
  const dayIndex = days.findIndex((entry) => entry.day === day);
  const previousDay = days[dayIndex - 1]?.day;
  const nextDay = days[dayIndex + 1]?.day;
  const previousOpen = previousDay !== undefined && !blockingCourseDay(days, previousDay, progress.confirmedDays);
  const nextOpen = nextDay !== undefined && !blockingCourseDay(days, nextDay, progress.confirmedDays);
  const hasPractice = Boolean(lesson?.practice || lesson?.practiceAvailable);
  const copy = COPY[language];

  function followLessonFragment(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const link = event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
      : null;
    if (!link?.hash || link.target || link.hasAttribute('download')) return;

    event.preventDefault();
    const oldURL = window.location.href;
    if (window.location.hash !== link.hash) {
      // Next.js preserves its routing state for pushState entries used by Back.
      window.history.pushState(null, '', link.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }));
    }
    if (link.hash === '#day-practice' || link.hash.startsWith(`#${lesson?.id}-section-`)) setTab(null);
    document.getElementById(link.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }

  return (
    <>
      <DayStrip
        courseId={courseId}
        section={stripSection}
        days={days}
        selectedDay={day}
        confirmed={progress.confirmedDays}
      />
      <p className="badge mb-4 w-fit">{ui.day} {day}</p>

      {blocker ? (
        <div className="grid justify-items-start gap-3 rounded-2xl border border-border bg-card p-5">
          <p role="alert">{labels.blocked(blocker.day)}</p>
          <Link
            className="button primary"
            prefetch={false}
            href={courseSectionHref(courseId, 'home', blocker.day)}
            transitionTypes={['nav-back']}
          >
            {ui.day} {blocker.day}
          </Link>
        </div>
      ) : loadingLesson ? (
        <LoadingState label={COPY[language].loading} />
      ) : lesson && item ? (
        <article
          ref={article}
          onClick={followLessonFragment}
          className="grid min-w-0 scroll-mt-24 grid-cols-1 gap-6 rounded-2xl border border-border bg-card p-4 sm:p-7 [&_pre]:max-w-full [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-code [&_pre]:p-4 [&_pre]:text-[13px] [&_pre]:leading-6 [&_pre]:text-code-foreground"
          id={lesson.id}
          key={lesson.id}
        >
          <header
            className={cn(
              'grid gap-2',
              !testsPage && 'sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-x-3',
            )}
          >
            <h2 className="text-2xl leading-8 font-semibold tracking-tight">
              {text(lesson.title)}
            </h2>
            {!testsPage && (
              <div className="flex flex-wrap items-center gap-2">
                <LessonAudioPlayer
                  title={text(lesson.title)}
                  text={[
                    text(lesson.summary),
                    ...lesson.sections.map((section) => `${text(section.title)}. ${text(section.body)}`),
                  ].join(' ')}
                  locale={language}
                  contentLocale={contentLanguage}
                />
                <BookmarkButton target={{ courseId, day }} title={text(lesson.title)} />
              </div>
            )}
            {testsPage && (
              <p className="max-w-[80ch] text-[15px] leading-6 text-muted-foreground">
                {text(lesson.summary)}
              </p>
            )}
          </header>

          {testsPage ? (
            <DayExam
              courseId={courseId}
              item={{ ...item, lesson: 'sections' in item.lesson ? item.lesson : lesson }}
              plan={plan}
            />
          ) : (
            <>
              {isInterviewDay(day) &&
                dayExamInterview(lesson, day) &&
                !progress.daySubmissions?.[lesson.id] && (
                  <p
                    role="status"
                    className="rounded-xl border border-primary/25 bg-primary-soft p-4 font-medium text-foreground"
                  >
                    {labels.notice}
                  </p>
                )}
              <div
                role="group"
                aria-label={copy.home}
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted p-1"
              >
                <button
                  type="button"
                  aria-pressed={tab === 'learn'}
                  className={cn('button', tab === 'learn' ? 'primary' : 'subtle')}
                  onClick={() => setTab({ hash, tab: 'learn' })}
                >
                  {copy.learn}
                </button>
                <button
                  type="button"
                  aria-pressed={tab === 'practice'}
                  className={cn('button', tab === 'practice' ? 'primary' : 'subtle')}
                  onClick={() => setTab({ hash, tab: 'practice' })}
                  title={lockedPractice ? PRACTICE_LOCK_COPY[language].title : undefined}
                >
                  {lockedPractice && <LockKeyhole size={17} aria-hidden="true" />}
                  {copy.practice}
                </button>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                {tab === 'learn'
                  ? labels.learn
                  : lockedPractice
                    ? PRACTICE_LOCK_COPY[language].title
                    : labels.practice}
              </p>
              {tab === 'learn' ? (
                <PaidLessonFormat
                  allowed={presentationAllowed}
                  source={{ course: courseId, lesson: lesson.id, lang: contentLanguage }}
                  language={language}
                  readingFragment={hash}
                  headingLevel={3}
                >
                  <LearnStep
                    courseId={courseId}
                    lesson={lesson}
                    plan={plan}
                    studied={studied}
                    hash={manualTab ? '' : hash}
                  />
                </PaidLessonFormat>
              ) : (
                <PracticeStep
                  courseId={courseId}
                  lesson={lesson}
                  practiced={practiced}
                  access={practiceAccess}
                  scrollToPractice={practiceAnchor && !manualTab}
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                {tab === 'learn' && hasPractice && !lockedPractice && (
                  <a
                    className={cn('button', studied ? 'primary' : 'subtle')}
                    href="#day-practice"
                  >
                    {labels.goToPractice}
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
                <Link
                  className={cn(
                    'button',
                    studied && (tab === 'practice' || !hasPractice || lockedPractice) ? 'primary' : 'subtle',
                  )}
                  prefetch={false}
                  href={courseSectionHref(courseId, 'answers', day)}
                  transitionTypes={['nav-forward']}
                >
                  {ui.answersInterview}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              {(previousOpen || nextOpen) && (
                <nav aria-label={labels.dayNavigation} className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3">
                  {previousOpen && (
                    <Link
                      className="text-link inline-flex min-h-11 items-center gap-1.5 text-sm"
                      prefetch={false}
                      href={courseSectionHref(courseId, 'home', previousDay)}
                      transitionTypes={['nav-back']}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      {labels.previousDay(previousDay)}
                    </Link>
                  )}
                  {nextOpen && (
                    <Link
                      className="text-link inline-flex min-h-11 items-center gap-1.5 text-sm"
                      prefetch={false}
                      href={courseSectionHref(courseId, 'home', nextDay)}
                      transitionTypes={['nav-forward']}
                    >
                      {labels.nextDay(nextDay)}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </article>
      ) : (
        <p role="alert">{ui.missingDay}</p>
      )}
    </>
  );
}
