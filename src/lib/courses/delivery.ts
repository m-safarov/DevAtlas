import type { Locale } from '@/lib/locale';
import { courseMonthPlan } from './plan';
import {
  courseTextLanguage,
  type CourseContent,
  type CourseDayDelivery,
  type CourseDelivery,
  type CourseIndex,
  type CourseLesson,
} from './schema';

export type CourseWorkspaceDelivery = { index: CourseIndex; selected?: CourseDayDelivery };

function publicCourseLesson(lesson: CourseLesson): CourseLesson {
  const { practice, learningFlow, ...publicLesson } = lesson;
  const publicFlow = learningFlow ? (() => {
    const { guidedPractice: _guided, miniChallenge: _challenge, ...freeFlow } = learningFlow;
    return freeFlow;
  })() : undefined;
  return {
    ...publicLesson,
    practiceAvailable: Boolean(practice),
    ...(publicFlow ? { learningFlow: publicFlow } : {}),
  };
}

/** Public lesson/quiz view. Never mutate the cached canonical authoring content. */
export function publicCourseContent(content: CourseContent): CourseDelivery {
  return {
    ...content,
    lessons: content.lessons.map(publicCourseLesson),
  };
}

/** Detect fallback using the same text selection rule as the lesson view. */
export function courseFallbackLanguage(lessons: CourseLesson[], language: Locale) {
  for (const lesson of lessons) {
    const values = [
      lesson.title,
      lesson.summary,
      ...lesson.sections.flatMap((part) => [part.title, part.body]),
      ...lesson.questions.flatMap((question) => [question.question, question.answer, ...question.options]),
      ...(lesson.practice
        ? [lesson.practice.task, lesson.practice.hint, ...lesson.practice.criteria]
        : []),
    ];
    for (const value of values) {
      const shown = courseTextLanguage(value, language);
      if (shown !== language) return shown;
    }
  }
  return null;
}

export function courseIndex(content: CourseContent): CourseIndex {
  const plan: CourseIndex['plan'] = courseMonthPlan(content.lessons).map(({ day, lesson }) => ({
    day,
    section: 'answers',
    lesson: {
      id: lesson.id,
      title: lesson.title,
      summary: lesson.summary,
      questions: lesson.questions.map(({ id }) => ({ id })),
      ...(lesson.interview ? { interview: { id: lesson.interview.id } } : {}),
      practiceAvailable: Boolean(lesson.practice),
    },
  }));
  const scheduledIds = new Set(plan.map(({ lesson }) => lesson.id));
  const referenceIds = content.lessons
    .filter((lesson) => !scheduledIds.has(lesson.id))
    .map((lesson) => lesson.id);
  return {
    files: content.files,
    plan,
    fallback: {
      ru: false,
      en: Boolean(courseFallbackLanguage(content.lessons, 'en')),
      tg: Boolean(courseFallbackLanguage(content.lessons, 'tg')),
    },
    ...(referenceIds.length ? { referenceIds } : {}),
  };
}

export function courseDayDelivery(
  content: CourseContent,
  day: number,
  practice: boolean,
  referenceId?: string,
): CourseDayDelivery | undefined {
  const plan = courseMonthPlan(content.lessons);
  const scheduled = plan.find((entry) => entry.day === day)?.lesson;
  if (!scheduled || (referenceId && plan.some(({ lesson }) => lesson.id === referenceId)))
    return undefined;
  const lesson = referenceId
    ? content.lessons.find((entry) => entry.id === referenceId)
    : scheduled;
  return lesson ? { day, lesson: practice ? lesson : publicCourseLesson(lesson) } : undefined;
}

export function courseWorkspaceDelivery(
  content: CourseContent,
  section: string,
  day?: number,
): CourseWorkspaceDelivery {
  const selected = day === undefined || section === 'plan' || section === 'revision'
    ? undefined
    : courseDayDelivery(content, day, section === 'home');
  return {
    index: courseIndex(content),
    ...(selected ? { selected } : {}),
  };
}
