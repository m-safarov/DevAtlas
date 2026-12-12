'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { REVIEW_COPY, ReviewSummary, reviewTotals } from '@/components/learning/review-summary';
import { ReviewHourglass } from '@/components/learning/review-hourglass';
import type { CourseProgress } from '@/lib/account/progress';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { courseSectionHref } from '@/lib/courses/links';
import { courseText, type CourseIndex, type CourseLesson } from '@/lib/courses/schema';
import type { CourseAccessTier } from '@/lib/courses/access';
import { fetchCourseDay } from '@/lib/courses/fetch-course';
import { COPY } from '@/lib/i18n';
import { dateKey } from '@/lib/learning';
import { reviewPlan } from '@/lib/progress/review-plan';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { CourseQuestion } from './course-question';
import { courseDisplayName } from '@/lib/catalog-copy';

/**
 * One review page: questions with a mistake and questions that are due again today.
 * (Revision and weak topics used to be two pages doing almost the same job.)
 */
export function CourseReview({
  courseId,
  index,
  tier,
  userId,
  progress,
  currentDay,
}: {
  courseId: ImportedCourseId;
  index: CourseIndex;
  tier: CourseAccessTier | null;
  userId: string | null;
  progress: CourseProgress;
  currentDay: number;
}) {
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const ui = LEARNING_UI_COPY[language];

  const days = index.plan;
  const lessons = days.map(({ day, lesson }) => ({
    id: lesson.id,
    title: courseText(lesson.title, contentLanguage),
    questionIds: [
      ...lesson.questions.map((question) => question.id),
      ...(lesson.interview ? [lesson.interview.id] : []),
    ],
    lessonHref: courseSectionHref(courseId, 'home', day),
    quizHref: courseSectionHref(courseId, 'tests', day),
  }));

  // The queue is fixed once it has questions, so an answered question does not
  // disappear from the list while the learner is still reading the feedback.
  const live = reviewPlan(lessons, progress, dateKey());
  const [plan, setPlan] = useState(live);
  const hasQuestions = (items: typeof live) => items.some((lesson) => lesson.reviewIds.length > 0);
  if (!hasQuestions(plan) && hasQuestions(live)) setPlan(live);
  const selected = plan.filter((lesson) => lesson.reviewIds.length > 0);
  const totals = reviewTotals(selected);

  return (
    <section className="grid gap-5" aria-label={REVIEW_COPY.title[language]}>
      <ReviewSummary {...totals} />

      {!selected.length && (
        <div className="review-empty glass-panel">
          <ReviewHourglass courseId={courseId} />
          <p>{REVIEW_COPY.empty[language]}</p>
          <Link className="button primary" prefetch={false} href={courseSectionHref(courseId, 'home', currentDay)}>
            {REVIEW_COPY.openDay[language]}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      {selected.map((item) => {
        const entry = days.find((day) => day.lesson.id === item.id);
        if (!entry) return null;
        const { day } = entry;
        return (
          <article
            className="grid gap-4 rounded-2xl border border-border bg-card p-5"
            key={item.id}
          >
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="badge">{ui.day} {day}</span>
              <h2 className="min-w-0 flex-1 text-lg font-semibold">
                {courseText(entry.lesson.title, contentLanguage)}
              </h2>
              <Link className="text-link text-sm" prefetch={false} href={item.lessonHref}>
                {REVIEW_COPY.theory[language]}
              </Link>
            </header>
            <p className="text-sm font-medium text-brand">
              {courseDisplayName(courseId, language)}
            </p>
            <ReviewQuestions courseId={courseId} tier={tier} userId={userId} day={day} ids={item.reviewIds} />
          </article>
        );
      })}
    </section>
  );
}

function ReviewQuestions({ courseId, tier, userId, day, ids }: {
  courseId: ImportedCourseId;
  tier: CourseAccessTier | null;
  userId: string | null;
  day: number;
  ids: readonly string[];
}) {
  const language = useLearningStore((state) => state.language);
  const ui = LEARNING_UI_COPY[language];
  const [lesson, setLesson] = useState<CourseLesson>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
    fetchCourseDay(courseId, tier, signal, day, { expectedUserId: userId }).then((result) => {
      if (controller.signal.aborted) return;
      if ('selected' in result) setLesson(result.selected.lesson);
      else setFailed(true);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [courseId, tier, userId, day, retry]);

  if (failed) return (
    <div>
      <p role="alert">{ui.courseUnavailable}</p>
      <button type="button" className="button subtle" onClick={() => {
        setFailed(false);
        setRetry((value) => value + 1);
      }}>{ui.retry}</button>
    </div>
  );
  if (!lesson) return <p role="status">{COPY[language].loading}</p>;
  const queue = new Set(ids);
  return (
    <>
      {(lesson.practice || lesson.practiceAvailable) && (
        <Link className="text-link w-fit text-sm" prefetch={false} href={courseSectionHref(courseId, 'practice', day)}>
          {ui.day} {day} · {COPY[language].practice}
        </Link>
      )}
      {lesson.interview && queue.has(lesson.interview.id) && (
        <CourseQuestion courseId={courseId} lesson={lesson} question={lesson.interview} mode="interview" />
      )}
      {lesson.questions.filter((question) => queue.has(question.id)).map((question) => (
        <CourseQuestion key={question.id} courseId={courseId} lesson={lesson} question={question} mode="revision" />
      ))}
    </>
  );
}
