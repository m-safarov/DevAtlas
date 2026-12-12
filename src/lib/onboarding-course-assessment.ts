import { loadCourseContent } from '@/lib/courses/content';
import type { CourseId } from '@/lib/courses/ids';
import { courseMonthPlan } from '@/lib/courses/plan';
import type { CourseLesson, CourseText } from '@/lib/courses/schema';
import { COURSE_ASSESSMENT_EXPLANATIONS } from './onboarding-course-assessment-explanations';
import type { OnboardingCourseQuestion } from './onboarding-course-assessment-types';
import type { PlacementLevel, PlacementTier, Text } from './placement-types';

type CourseQuestion = Omit<OnboardingCourseQuestion, 'tier'>;
type QuestionSource = CourseLesson['questions'][number];

const positions: Record<PlacementLevel, readonly [number, PlacementTier][]> = {
  beginner: [
    [0, 1],
    [0.08, 1],
    [0.16, 1],
    [0.32, 2],
    [0.46, 2],
    [0.69, 3],
  ],
  middle: [
    [0.1, 1],
    [0.22, 1],
    [0.39, 2],
    [0.53, 2],
    [0.73, 3],
    [0.87, 3],
  ],
  advanced: [
    [0.17, 1],
    [0.29, 1],
    [0.49, 2],
    [0.64, 2],
    [0.84, 3],
    [0.96, 3],
  ],
};

function localized(value: CourseText): Text {
  return { tg: value.tg, ru: value.ru, en: value.en ?? value.ru };
}

function concise(value: string) {
  const paragraph = value.trim().split(/\r?\n\s*\r?\n/, 1)[0];
  if (paragraph.length <= 700) return paragraph;
  return paragraph.slice(0, 700).replace(/\s+\S*$/, '') + '…';
}

function toQuestion(
  item: QuestionSource,
  section?: CourseLesson['sections'][number],
): CourseQuestion | null {
  const [first, second, third] = item.options;
  if (
    item.options.length !== 3 ||
    (item.correctIndex !== 0 && item.correctIndex !== 1 && item.correctIndex !== 2)
  )
    return null;

  const right = localized(item.options[item.correctIndex]);
  const answer = localized(item.answer);
  const context = section ? localized(section.body) : null;
  const explanation = COURSE_ASSESSMENT_EXPLANATIONS[item.id];
  if (!explanation && !context && answer.en === right.en) return null;

  return {
    id: item.id,
    question: localized(item.question),
    options: [localized(first), localized(second), localized(third)],
    correctIndex: item.correctIndex,
    explanation: explanation ?? {
      tg: concise(answer.tg === right.tg ? (context?.tg ?? answer.tg) : answer.tg),
      ru: concise(answer.ru === right.ru ? (context?.ru ?? answer.ru) : answer.ru),
      en: concise(answer.en === right.en ? (context?.en ?? answer.en) : answer.en),
    },
  };
}

async function availableQuestions(courseId: CourseId): Promise<CourseQuestion[][]> {
  if (courseId === 'react') {
    const [{ QUIZ_QUESTIONS }, { orderedOptions }, { tr }, { reactFieldEdits }, { publishedRevisions }] = await Promise.all([
      import('@/content/course'),
      import('@/lib/learning'),
      import('@/lib/translate'),
      import('@/lib/courses/react-revisions'),
      import('@/lib/courses/published-revisions'),
    ]);
    const edits = reactFieldEdits(await publishedRevisions('react'), 'quiz');
    const text = (value: string) => ({ tg: value, ru: tr(value, 'ru'), en: tr(value, 'en') });
    const byTopic = new Map<string, CourseQuestion[]>();
    for (const item of [...QUIZ_QUESTIONS].sort((a, b) => a.month - b.month)) {
      if (!item.explanation?.trim()) continue;
      const options = orderedOptions(item);
      const question = toQuestion({
        id: item.id,
        question: edits[item.id + '.question'] ?? text(item.question),
        answer: edits[item.id + '.explanation'] ?? text(item.explanation),
        options: options.map(text),
        correctIndex: options.indexOf(item.answer),
      });
      if (!question) continue;
      const group = byTopic.get(item.topicId) ?? [];
      if (item.code.length) question.code = item.code.join('\n\n');
      group.push(question);
      byTopic.set(item.topicId, group);
    }
    return [...byTopic.values()];
  }

  const { lessons } = await loadCourseContent(courseId, { allowBundledFallback: true });
  return courseMonthPlan(lessons)
    .map(({ lesson }) =>
      lesson.questions.flatMap((item) => {
        // A platform eligibility threshold is not evidence of the learner's editing skills.
        if (item.id === 'ai-cartoon-shorts-day-25-q2') return [];
        const section =
          item.relatedSection === undefined ? undefined : lesson.sections[item.relatedSection];
        const question = toQuestion(item, section);
        return question ? [question] : [];
      }),
    )
    .filter((group) => group.length > 0);
}

export async function loadOnboardingCourseAssessment(
  courseId: CourseId,
  level: PlacementLevel,
): Promise<OnboardingCourseQuestion[]> {
  const groups = await availableQuestions(courseId);
  const targets = positions[level];
  if (groups.length < targets.length) return [];

  // Spread the sample through the curriculum and check a different lesson or React topic each time.
  let last = -1;
  return targets.map(([position, tier], index) => {
    last = Math.max(
      last + 1,
      Math.min(Math.round(position * (groups.length - 1)), groups.length - targets.length + index),
    );
    const group = groups[last];
    const item = group.find(({ correctIndex }) => correctIndex === index % 3) ?? group[0];
    return { ...item, tier };
  });
}
