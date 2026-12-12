'use client';

import Link from 'next/link';
import { OwnerEditLink } from '@/components/courses/owner-edit-link';
import { useMembershipStatus } from '@/components/courses/use-membership-status';
import { ArrowLeft } from 'lucide-react';
import { DayExam } from '@/components/courses/day-exam';
import { DAY_COPY } from '@/components/courses/course-day-copy';
import type { CoursePlanDay } from '@/lib/courses/plan';
import { courseText } from '@/lib/courses/schema';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';

export function ReactDayAssessment({
  month,
  day,
  plan,
  topicIds,
  studied,
}: {
  month: number;
  day: number;
  plan: CoursePlanDay[];
  topicIds: Record<string, string>;
  studied: string[];
}) {
  const state = useLearningStore();
  const firstMonth =
    month === 2
      ? plan.find((item) => !state.confirmedDays.includes(`1:${item.day}`))
      : undefined;
  const { isOwner } = useMembershipStatus();
  const prerequisite = firstMonth ??
    plan.find(
      (item) => item.day < day && !state.confirmedDays.includes(`${month}:${item.day}`),
    );
  const blocker = isOwner ? undefined : prerequisite;
  const ui = LEARNING_UI_COPY[state.language];
  const item = plan.find((candidate) => candidate.day === day);
  if (!item) return null;
  const quizTopic = topicIds[item.lesson.questions[0]?.id ?? item.lesson.interview?.id ?? ''];
  return (
    <section className="grid gap-4">
      <Link
        className="back-link w-fit"
        prefetch={false}
        href={`/home?month=${month}&day=${day}`}
        transitionTypes={['nav-back']}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {ui.day} {day}
      </Link>
      {isOwner && (quizTopic
        ? <OwnerEditLink courseId="react" record={'quiz/' + quizTopic} />
        : <OwnerEditLink courseId="react" day={day} month={month} />)}
      <h1>
        {ui.answersInterview} · {ui.day} {day}
      </h1>
      <h2>{courseText(item.lesson.title, state.contentLanguage)}</h2>
      {blocker ? (
        <Link
          className="text-link"
          href={`/home?month=${firstMonth ? 1 : month}&day=${blocker.day}`}
        >
          {DAY_COPY[state.language].blocked(blocker.day)}
        </Link>
      ) : (
        <DayExam
          ownerReview={isOwner && (Boolean(prerequisite) || !studied.every((id) => state.completedTopics.includes(id)))}
          courseId="react"
          item={item}
          plan={plan}
          react={{
            month,
            studied,
            topicIds,
          }}
        />
      )}
    </section>
  );
}
