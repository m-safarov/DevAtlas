import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { courseContentSchema, type CourseContent } from './schema';
import { COURSE_IDS, type ImportedCourseId } from './ids';

export type CourseCache = Map<ImportedCourseId, Promise<CourseContent>>;

export const importedCourseIds = COURSE_IDS.filter((id) => id !== 'react');
const localContent: CourseCache = new Map();

export function loadCachedCourse(cache: CourseCache, id: ImportedCourseId, read: () => Promise<unknown>) {
  const cached = cache.get(id);
  if (cached) return cached;

  const pending = read()
    .then((source) => {
      const course = courseContentSchema.parse(source);
      if (course.courseId !== id) throw new Error(`Unexpected course ID for ${id}`);
      return course;
    })
    .catch((error) => {
      cache.delete(id);
      throw error;
    });
  cache.set(id, pending);
  return pending;
}

export async function loadLocalCourseContent(id: ImportedCourseId): Promise<CourseContent> {
  if (!importedCourseIds.includes(id)) throw new Error('Unknown imported course');

  return loadCachedCourse(localContent, id, async () => {
    if (id === 'nextjs') return (await import('@/content/courses/nextjs')).default;
    if (id === 'html') return (await import('@/content/courses/html.json')).default;
    if (id === 'css') return (await import('@/content/courses/css.json')).default;
    // Keep newly bundled public courses available alongside older releases.
    if (id === 'ai-coding-tools')
      return (await import('@/content/courses/ai-coding-tools.json')).default;
    if (id === 'ai-cartoon-shorts')
      return (await import('@/content/courses/ai-cartoon-shorts.json')).default;

    const filename = path.join(process.cwd(), 'src', 'content', 'courses', `${id}.json`);
    return JSON.parse(await readFile(filename, 'utf8'));
  });
}
