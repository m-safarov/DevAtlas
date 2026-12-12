import 'server-only';
import { courseAccessTier } from './access';
import { importedCourseIds, loadCachedCourse, loadLocalCourseContent, type CourseCache } from './base-content';
import { downloadCourseObject, getCourseRelease, type CourseRelease } from './course-storage';
import { applyLessonRevisions, type PublishedRow } from './editor-fields';
import type { ImportedCourseId } from './ids';
import { publishedRevisions } from './published-revisions';
import type { CourseContent } from './schema';

export { loadLocalCourseContent } from './base-content';

const releaseContent = new WeakMap<CourseRelease, CourseCache>();

/** Cache only the verified source. Drafts never enter the learner response or the shared cache. */
export async function loadCourseContent(
  id: ImportedCourseId,
  { allowBundledFallback = false, published }: { allowBundledFallback?: boolean; published?: PublishedRow[] } = {},
): Promise<CourseContent> {
  if (!importedCourseIds.includes(id)) throw new Error('Unknown imported course');
  const [base, rows] = await Promise.all([
    loadBaseCourseContent(id, { allowBundledFallback }),
    published ?? publishedRevisions(id),
  ]);
  return applyLessonRevisions(base, rows);
}

export async function loadBaseCourseContent(
  id: ImportedCourseId,
  { allowBundledFallback = false }: { allowBundledFallback?: boolean } = {},
): Promise<CourseContent> {
  if (!importedCourseIds.includes(id)) throw new Error('Unknown imported course');

  try {
    return await loadReleasedCourse(id);
  } catch (error) {
    if (!allowBundledFallback || (id !== 'html' && id !== 'css') || courseAccessTier(id) !== 'starter')
      throw error;
    console.warn(`Course content release unavailable for ${id}; using bundled curriculum.`);
    return loadLocalCourseContent(id);
  }
}

async function loadReleasedCourse(id: ImportedCourseId): Promise<CourseContent> {
  const release = await getCourseRelease();
  const reference = release?.courses[id];
  if (!release || !reference) return loadLocalCourseContent(id);

  let cache = releaseContent.get(release);
  if (!cache) {
    cache = new Map();
    releaseContent.set(release, cache);
  }

  return loadCachedCourse(cache, id, async () => {
    const bytes = await downloadCourseObject(reference);
    return JSON.parse(bytes.toString('utf8'));
  });
}
