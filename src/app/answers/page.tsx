import { PageTransition } from '@/components/layout/page-transition';
import { AnswersLibrary } from '@/components/learning/answers-library';
import { titleMetadata } from '@/lib/page-titles';
import { ReactDayAssessment } from '@/components/learning/react-day-assessment';
import { reactAssessmentPlan } from '@/lib/courses/react-assessment-day';
import { publishedRevisions } from '@/lib/courses/published-revisions';
import { reactMonthDays } from '@/lib/react-plan';
import { buildReactLessonTranslations } from '@/lib/react-lesson-translations.server';
import {
  ANSWER_COUNT,
  ANSWER_PROGRESS_IDS,
  answerSummary,
  filterAnswerTopics,
  type AnswerSource,
} from '@/content/answers';

export function generateMetadata() {
  return titleMetadata('answers');
}
export default async function AnswersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const day = Number(params.day);
  if (typeof params.day === 'string' && Number.isInteger(day) && day >= 1 && day <= 30) {
    const month = Number(params.month) === 2 ? 2 : 1;
    const entry = reactMonthDays(month).find((candidate) => candidate.day === day);
    const { plan, topicIds } = reactAssessmentPlan(month, day, await publishedRevisions('react'));
    return (
      <PageTransition>
        <ReactDayAssessment
          month={month}
          day={day}
          plan={plan}
          topicIds={topicIds}
          studied={entry?.practiceOnly ? [] : (entry?.topics.map((topic) => topic.id) ?? [])}
        />
      </PageTransition>
    );
  }
  const source: AnswerSource = ['deep', 'quiz', 'interview'].includes(String(params.source))
    ? (params.source as AnswerSource)
    : 'all';
  const group = [1, 2, 3].includes(Number(params.group)) ? Number(params.group) : 0;
  const query = typeof params.q === 'string' ? params.q.slice(0, 200) : '';
  const topics = filterAnswerTopics(source, group, query);
  const pageCount = Math.max(1, Math.ceil(topics.length / 18));
  const page = Math.min(
    pageCount,
    Math.max(1, Number.isInteger(Number(params.page)) ? Number(params.page) : 1),
  );
  const groups = [1, 2, 3].map((id) => ({
    id,
    count: filterAnswerTopics(source, id, '').reduce(
      (sum, topic) => sum + topic.questions.length,
      0,
    ),
  }));
  const deepAnswers = filterAnswerTopics('deep', 0, '').reduce(
    (sum, topic) => sum + topic.questions.length,
    0,
  );
  const pageTopics = topics.slice((page - 1) * 18, page * 18).map(answerSummary);
  return (
    <PageTransition>
      <AnswersLibrary
        topics={pageTopics}
        translations={buildReactLessonTranslations([], [], pageTopics.flatMap(({ title, preview }) => [title, preview]))}
        source={source}
        group={group}
        query={query}
        page={page}
        pageCount={pageCount}
        totalTopics={topics.length}
        totalAnswers={ANSWER_COUNT}
        deepAnswers={deepAnswers}
        progressIds={ANSWER_PROGRESS_IDS}
        groups={groups}
      />
    </PageTransition>
  );
}
