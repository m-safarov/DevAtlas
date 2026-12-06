import { coursePath, courseSectionHref } from '@/lib/courses/links';
import type { CourseId } from '@/lib/courses/ids';
import type { InterfaceLocale } from '@/lib/locale';

/** A course or a lesson day. React numbers its days within month 1 or 2. */
export interface BookmarkTarget {
  courseId: CourseId;
  day?: number;
  month?: number;
}

export type BookmarkEdit = BookmarkTarget & { title: string };

/** JavaScript uses one course card, while its individual lesson URLs stay separate. */
export function courseBookmarkTarget(courseId: CourseId): BookmarkTarget {
  return { courseId: courseId === 'javascript-2' ? 'javascript-1' : courseId };
}

/** One bookmark per course or lesson day. */
export function bookmarkKey(target: BookmarkTarget) {
  if (target.day === undefined) return 'course:' + courseBookmarkTarget(target.courseId).courseId;
  return target.courseId === 'react'
    ? `react:${target.month ?? 1}:${target.day}`
    : `${target.courseId}:${target.day}`;
}

export function bookmarkHref(target: BookmarkTarget) {
  if (target.day === undefined) return coursePath(courseBookmarkTarget(target.courseId).courseId);
  return target.courseId === 'react'
    ? `/home?month=${target.month ?? 1}&day=${target.day}`
    : courseSectionHref(target.courseId, 'home', target.day);
}

export const BOOKMARKS_COPY: Record<
  InterfaceLocale,
  {
    title: string;
    subtitle: string;
    save: string;
    saved: string;
    remove: string;
    course: string;
    saveCourse: (name: string) => string;
    savedCourse: (name: string) => string;
    failed: string;
    empty: string;
  }
> = {
  ru: {
    title: 'Закладки',
    subtitle: 'Курсы и уроки, к которым вы хотите вернуться.',
    save: 'В закладки',
    saved: 'В закладках',
    remove: 'Удалить из закладок',
    course: 'Курс',
    saveCourse: (name) => 'Добавить курс в закладки · ' + name,
    savedCourse: (name) => 'Курс в закладках · ' + name,
    failed: 'Не удалось обновить закладку. Попробуйте ещё раз.',
    empty: 'Пока нет закладок. Нажмите на значок закладки у курса или урока.',
  },
  en: {
    title: 'Bookmarks',
    subtitle: 'Courses and lessons you want to come back to.',
    save: 'Bookmark',
    saved: 'Bookmarked',
    remove: 'Remove bookmark',
    course: 'Course',
    saveCourse: (name) => 'Bookmark course · ' + name,
    savedCourse: (name) => 'Course bookmarked · ' + name,
    failed: 'Could not update the bookmark. Try again.',
    empty: 'No bookmarks yet. Select the bookmark icon on a course or lesson.',
  },
  tg: {
    title: 'Захирашудаҳо',
    subtitle: 'Курсҳо ва дарсҳое, ки мехоҳед ба онҳо баргардед.',
    save: 'Захира кардан',
    saved: 'Захира шуд',
    remove: 'Аз захираҳо хориҷ кардан',
    course: 'Курс',
    saveCourse: (name) => 'Захира кардани курс · ' + name,
    savedCourse: (name) => 'Курс захира шуд · ' + name,
    failed: 'Нав кардани захира муяссар нашуд. Боз кӯшиш кунед.',
    empty: 'Ҳоло чизе захира нашудааст. Нишонаи захираро дар курс ё дарс пахш кунед.',
  },
  es: {
    title: 'Guardados',
    subtitle: 'Cursos y lecciones a los que quieres volver.',
    save: 'Guardar',
    saved: 'Guardado',
    remove: 'Quitar de guardados',
    course: 'Curso',
    saveCourse: (name) => 'Guardar curso · ' + name,
    savedCourse: (name) => 'Curso guardado · ' + name,
    failed: 'No se pudo actualizar el guardado. Inténtalo de nuevo.',
    empty: 'Aún no hay guardados. Pulsa el icono de guardado en un curso o lección.',
  },
};
