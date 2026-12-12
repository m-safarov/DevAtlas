// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCourseContent, loadLocalCourseContent } from '@/lib/courses/content';
import { publishedCatalog } from '@/lib/courses/published-catalog';
import { publishedLessonRevisions } from '@/lib/courses/published-revisions';
import { courseRecord } from '@/lib/courses/course-revision';
import { lessonRecord, makeSnapshot } from '@/lib/courses/editor-fields';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { catalogCourseStatuses } from '@/lib/courses/catalog-status';

const fixture = vi.hoisted(() => ({ connection: vi.fn(), admin: vi.fn(), release: vi.fn() }));
vi.mock('next/server', () => ({ connection: fixture.connection }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: fixture.admin }));
vi.mock('@/lib/courses/course-storage', () => ({ getCourseRelease: fixture.release }));

const courses = COURSE_CATALOG.filter(({ id }) => id === 'html');

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('DEVATLAS_CONTENT_REVISIONS', '1');
  fixture.release.mockResolvedValue(null);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('optional course editor', () => {
  it('does not read the database when revisions are disabled', async () => {
    vi.stubEnv('DEVATLAS_CONTENT_REVISIONS', '0');
    expect(await publishedCatalog(courses)).toEqual(catalogCourseStatuses(courses));
    expect(await loadCourseContent('html')).toBe(await loadLocalCourseContent('html'));
    expect(fixture.admin).not.toHaveBeenCalled();
    expect(fixture.connection).not.toHaveBeenCalled();
  });

  it('keeps the base catalog and lessons when the migration is unavailable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const query = {
      select: () => query, eq: () => query, not: () => query, in: () => query,
      order: () => query, range: () => query, error: { code: '42P01' },
    };
    fixture.admin.mockReturnValue({ from: () => query });
    expect(await publishedCatalog(courses)).toEqual(catalogCourseStatuses(courses));
    expect(await loadCourseContent('html')).toBe(await loadLocalCourseContent('html'));
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('does not apply incomplete results if a later page fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const range = vi.fn().mockResolvedValueOnce({
      data: Array.from({ length: 500 }, (_, i) => ({ course_id: 'html', record_id: 'lesson/' + i })),
      error: null,
    }).mockResolvedValueOnce({ data: null, error: { code: '503' } });
    const query = { select: () => query, in: () => query, not: () => query, order: () => query, range };
    fixture.admin.mockReturnValue({ from: () => query });
    expect((await publishedLessonRevisions(['html'])).size).toBe(0);
    expect(range).toHaveBeenLastCalledWith(500, 999);
  });

  it('uses only published language fields and preserves the safe bundled fallback', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const base = await loadLocalCourseContent('html');
    const record = lessonRecord(base.lessons[0], 'lesson');
    const published = [{ record_id: record.id, published: makeSnapshot(record.fields, { 'title.ru': 'Изменённый заголовок' }) }];
    fixture.release.mockRejectedValue(new Error('missing release'));
    await expect(loadCourseContent('html', { published })).rejects.toThrow('missing release');
    const course = await loadCourseContent('html', { allowBundledFallback: true, published });
    expect(course.lessons[0].title).toEqual({ ...base.lessons[0].title, ru: 'Изменённый заголовок' });
    expect(courseRecord('html').fields).not.toHaveProperty('title.es');
    expect(fixture.admin).not.toHaveBeenCalled();
  });
});
