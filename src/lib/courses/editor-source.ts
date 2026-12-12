import { loadBaseCourseContent } from './content';
import { courseRecord } from './course-revision';
import { lessonRecord, type EditorRecord } from './editor-fields';
import { courseMonthPlan } from './plan';
import type { CourseId } from './ids';
import { coursePublishedDays } from '@/content/courses/catalog';

export async function editorSource(courseId: CourseId, recordId: string, day?: number) {
  const summary = courseRecord(courseId);
  const records: { id: string; title: string; day?: number }[] = [
    { id: summary.id, title: summary.title },
  ];
  let selected: EditorRecord | undefined = recordId === 'course' ? summary : undefined;
  if (!coursePublishedDays(courseId)) return { records, selected };
  if (courseId === 'react') {
    const [{ reactMonthDays }, { questionsForTopic }, { reactTopicRecord }] = await Promise.all([
      import('@/lib/react-plan'),
      import('@/content/course'),
      import('./react-revisions'),
    ]);
    const seen = new Set<string>();
    for (const month of [1, 2])
      for (const entry of reactMonthDays(month)) {
        const n = (month - 1) * 30 + entry.day;
        for (const topic of entry.topics) {
          for (const part of ['lesson', 'practice', 'quiz'] as const) {
            const id = part + '/' + topic.id;
            const choose =
              (!recordId && day === n && part === 'lesson' && !selected) || recordId === id;
            if (
              (!seen.has(id) || choose) &&
              (part !== 'quiz' || questionsForTopic(topic.id).length)
            ) {
              if (!seen.has(id)) records.push({ id, title: topic.titleRu, day: n });
              if (choose) selected = reactTopicRecord(topic, questionsForTopic(topic.id), part);
              seen.add(id);
            }
          }
        }
      }
  } else {
    const content = await loadBaseCourseContent(courseId);
    const days = new Map(
      courseMonthPlan(content.lessons).map((item) => [item.lesson.id, item.day]),
    );
    for (const lesson of content.lessons) {
      const n = days.get(lesson.id);
      for (const part of ['lesson', 'practice', 'quiz'] as const) {
        if (
          (part === 'practice' && !lesson.practice) ||
          (part === 'quiz' && !lesson.questions.length && !lesson.interview)
        )
          continue;
        const id = part + '/' + lesson.id;
        records.push({ id, title: lesson.title.ru, day: n });
        if (recordId === id || (!recordId && n === day && part === 'lesson'))
          selected = lessonRecord(lesson, part);
      }
    }
  }
  return { records, selected };
}
