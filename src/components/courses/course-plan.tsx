'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, LockKeyhole } from 'lucide-react';
import type { CourseProgress } from '@/lib/account/progress';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { coursePlanDayAnchor, courseSectionHref } from '@/lib/courses/links';
import type { CourseDayItem, CoursePlanLesson } from '@/lib/courses/plan';
import { blockingCourseDay } from '@/lib/courses/strict-attempt';
import { courseText, type CourseLesson } from '@/lib/courses/schema';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { MASTERY_LABELS } from './course-workspace-copy';
import { DAY_COPY } from './course-day-copy';

/** Days from 15 onwards are marked as the harder half of a course. */
const HARDER_FROM_DAY = 15;

const TYPESCRIPT_ADVANCED = {
  ru: { lessons: 'Продвинутые темы с урока 15', project: 'Проект: типизированный API задач' },
  tg: { lessons: 'Мавзӯъҳои пешрафта аз дарси 15', project: 'Лоиҳа: API-и типдори вазифаҳо' },
  en: { lessons: 'Advanced topics from lesson 15', project: 'Project: Typed Task API' },
};

/** Course overview: overall progress and one card per day. */
export function CoursePlan({
  courseId,
  isOwner = false,
  finalLink,
  days,
  selectedDay,
  progress,
}: {
  courseId: ImportedCourseId;
  isOwner?: boolean;
  finalLink?: React.ReactNode;
  days: CourseDayItem<CoursePlanLesson>[];
  selectedDay: number;
  progress: CourseProgress;
}) {
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const ui = LEARNING_UI_COPY[language];
  const labels = DAY_COPY[language];
  const text = (value: CourseLesson['title']) => courseText(value, contentLanguage);
  const [blocked, setBlocked] = useState<number | null>(null);

  const isMastered = (questionId: string) => progress.masteredQuestions.includes(questionId);
  const doneDays = days.filter((entry) => entry.status === 'done').length;
  const totalQuestions = days.reduce((sum, entry) => sum + entry.lesson.questions.length, 0);
  const masteredQuestions = days.reduce(
    (sum, entry) => sum + entry.lesson.questions.filter((q) => isMastered(q.id)).length,
    0,
  );
  const percentDone = (doneDays / Math.max(1, days.length)) * 100;
  const currentDay = days.find((entry) => entry.status === 'current');
  const nextLesson = currentDay && (isOwner || !blockingCourseDay(days, currentDay.day, progress.confirmedDays))
    ? currentDay
    : null;

  useEffect(() => {
    const id = coursePlanDayAnchor(selectedDay);
    if (window.location.hash !== `#${id}`) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === `#${id}`)
        document.getElementById(id)?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedDay]);

  return (
    <>
      <div className="plan-summary">
        {finalLink}
      <div className="panel learning-overview">
        <BookOpen size={22} aria-hidden="true" />
        <div>
          <h2>{ui.courseProgress}</h2>
          <p>
            {doneDays} / {days.length} {ui.completedDays} · {MASTERY_LABELS.quiz[language]}{' '}
            {masteredQuestions} / {totalQuestions}
          </p>
          <div className="progress-track">
            <span style={{ width: `${percentDone}%` }} />
          </div>
          {nextLesson && (
            <Link
              className="button primary mt-4"
              href={courseSectionHref(courseId, 'home', nextLesson.day)}
              prefetch={false}
              transitionTypes={['nav-forward']}
            >
              {doneDays || progress.completedTopics.includes(nextLesson.lesson.id)
                ? labels.continueDay(nextLesson.day)
                : labels.startDay(nextLesson.day)}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
      </div>
      {courseId === 'typescript' && (
        <nav className="button-row" aria-label="TypeScript Advanced">
          <Link
            className="button subtle"
            href={courseSectionHref(courseId, 'plan', HARDER_FROM_DAY) + '#' + coursePlanDayAnchor(HARDER_FROM_DAY)}
            prefetch={false}
          >
            {TYPESCRIPT_ADVANCED[language].lessons}
          </Link>
          <Link className="button subtle" href="/courses/typescript/project?stage=advanced">
            {TYPESCRIPT_ADVANCED[language].project}
          </Link>
        </nav>
      )}
      {!isOwner && blocked !== null && (
        <p role="status" className="panel mb-4 p-4">
          {labels.blocked(blocked)}
        </p>
      )}

      <div className="day-card-grid">
        {days.map((entry) => {
          const blocker = !isOwner && blockingCourseDay(days, entry.day, progress.confirmedDays);
          const questions = entry.lesson.questions;
          const allMastered = questions.length > 0 && questions.every((q) => isMastered(q.id));
          const className =
            'panel day-card scroll-mt-24 ' +
            (selectedDay === entry.day ? 'is-current' : '') +
            (entry.status === 'done' ? ' is-done' : '') +
            (entry.status === 'current' ? ' is-next' : '') +
            (blocker ? ' is-locked' : '');

          const contents = (
            <>
              <div className="between">
                <span className="eyebrow">
                  {ui.day} {entry.day}
                </span>
                {blocker ? (
                  <LockKeyhole size={18} aria-hidden="true" />
                ) : entry.status === 'done' ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <span className="badge">
                    {entry.status === 'current'
                      ? ui.current
                      : entry.day < HARDER_FROM_DAY
                        ? ui.basics
                        : ui.harder}
                  </span>
                )}
                {allMastered && (
                  <span className="badge mastery-badge">{MASTERY_LABELS.done[language]}</span>
                )}
              </div>
              <h2>{text(entry.lesson.title)}</h2>
              <p>{text(entry.lesson.summary)}</p>
              {blocker ? (
                <span className="mt-auto text-sm text-muted-foreground">
                  {labels.prerequisite(blocker.day)}
                </span>
              ) : (
                <span className="text-link">
                  {ui.openDay} <ArrowRight size={15} aria-hidden="true" />
                </span>
              )}
            </>
          );
          return blocker ? (
            <button
              id={coursePlanDayAnchor(entry.day)}
              key={entry.day}
              type="button"
              className={className + ' text-left'}
              title={labels.blocked(blocker.day)}
              aria-current={selectedDay === entry.day ? 'step' : undefined}
              onClick={() => setBlocked(blocker.day)}
            >
              {contents}
            </button>
          ) : (
            <Link
              id={coursePlanDayAnchor(entry.day)}
              prefetch={false}
              key={entry.day}
              href={courseSectionHref(courseId, 'home', entry.day)}
              className={className}
              aria-current={selectedDay === entry.day ? 'step' : undefined}
              transitionTypes={['nav-forward']}
            >
              {contents}
            </Link>
          );
        })}
      </div>
    </>
  );
}
