// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import css from '@/content/courses/css.json';
import html from '@/content/courses/html.json';
import nextjs from '@/content/courses/nextjs';
import { coursePublishedDays } from '@/content/courses/catalog';
import { COURSE_IDS } from '@/lib/courses/ids';
import { courseContentSchema, courseDayDeliverySchema, courseDeliverySchema, courseIndexSchema } from '@/lib/courses/schema';
import { courseDayDelivery, courseIndex, publicCourseContent } from '@/lib/courses/delivery';

const mocks = vi.hoisted(() => ({ load: vi.fn(), user: vi.fn(), server: vi.fn(), membership: vi.fn(), paidCourse: '' }));
vi.mock('@/lib/courses/content', () => ({ loadCourseContent: mocks.load }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.server }));
vi.mock('@/lib/billing/entitlements', () => ({ serverMembership: mocks.membership }));
vi.mock('@/lib/courses/access', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/courses/access')>();
  return {
    ...actual,
    courseAccessTier: (id: string) => id === mocks.paidCourse ? 'pro' : actual.courseAccessTier(id),
  };
});
import { GET } from '@/app/api/courses/[courseId]/route';

const canonical = courseContentSchema.parse(html);
const nextCourse = courseContentSchema.parse(nextjs);
const cssCourse = courseContentSchema.parse(css);

function request(includePractice = false, token = '', query = '', courseId = 'html') {
  const search = new URLSearchParams(query);
  if (includePractice) search.set('practice', '1');
  return GET(new Request(`https://example.test/api/courses/${courseId}?${search}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  }), { params: Promise.resolve({ courseId }) });
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.paidCourse = '';
  mocks.load.mockImplementation((id: string) => Promise.resolve(
    id === 'nextjs' ? nextCourse : id === 'css' ? cssCourse : canonical
  ));
  mocks.server.mockReturnValue({});
  mocks.user.mockResolvedValue({ id: 'verified-user' });
  mocks.membership.mockResolvedValue({ available: true, tier: 'starter' });
});

describe('public course delivery formats', () => {
  it('omits practice details from the lesson-only format without changing authored content', () => {
    const before = JSON.stringify(canonical);
    const projected = publicCourseContent(canonical);
    expect(courseDeliverySchema.safeParse(projected).success).toBe(true);
    expect(JSON.stringify(canonical)).toBe(before);
    expect(projected.lessons.map(lesson => lesson.id)).toEqual(canonical.lessons.map(lesson => lesson.id));
    for (const [index, lesson] of projected.lessons.entries()) {
      const original = canonical.lessons[index];
      expect(lesson.practiceAvailable).toBe(Boolean(original.practice));
      expect(lesson).not.toHaveProperty('practice');
      expect(lesson.questions).toEqual(original.questions);
      expect(lesson.sections).toEqual(original.sections);
      expect(lesson.prerequisiteDays).toEqual(original.prerequisiteDays);
      if (original.learningFlow) {
        expect(lesson.learningFlow).not.toHaveProperty('guidedPractice');
        expect(lesson.learningFlow).not.toHaveProperty('miniChallenge');
        expect(lesson.learningFlow?.prediction).toEqual(original.learningFlow.prediction);
        expect(lesson.learningFlow?.demo).toEqual(original.learningFlow.demo);
      }
    }
    // Redaction is a delivery contract, never a weakening of authored lesson validation.
    expect(courseContentSchema.safeParse(projected).success).toBe(false);
  });

  it('serves the lesson-only response without authenticating', async () => {
    const response = await request();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('public, max-age=60');
    expect(await response.json()).toEqual(publicCourseContent(canonical));
    expect(mocks.user).not.toHaveBeenCalled();
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it.each(['', 'verified'])('returns full practice independently of billing (token %j)', async (token) => {
    mocks.membership.mockResolvedValue({ available: false, tier: 'starter' });
    const response = await request(true, token);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual(canonical);
    expect(mocks.user).not.toHaveBeenCalled();
    expect(mocks.server).not.toHaveBeenCalled();
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it.each([canonical, nextCourse])('delivers an index and only the selected $courseId day across route entries', async (source) => {
    const { courseId } = source;
    const CoursePage = (await import('@/app/courses/[courseId]/[section]/page')).default;
    const TestsPage = (await import('@/app/tests/page')).default;
    const course = await CoursePage({ params: Promise.resolve({ courseId, section: 'home' }), searchParams: Promise.resolve({ day: '1' }) });
    const tests = await TestsPage({ searchParams: Promise.resolve({ course: courseId, day: '1' }) });
    const plan = await CoursePage({ params: Promise.resolve({ courseId, section: 'plan' }), searchParams: Promise.resolve({}) });
    const resume = await CoursePage({ params: Promise.resolve({ courseId, section: 'home' }), searchParams: Promise.resolve({}) });
    const courseProps = course.props.children.props;
    const testsProps = tests.props.children.props;
    expect(courseProps.initialContent).toBeUndefined();
    expect(testsProps.initialContent).toBeUndefined();
    expect(courseProps.initialWorkspace.selected).toEqual({ day: 1, lesson: source.lessons[0] });
    expect(testsProps.initialWorkspace.selected.lesson).not.toHaveProperty('practice');
    const index = courseIndexSchema.parse(courseProps.initialWorkspace.index);
    expect(index.plan).toHaveLength(coursePublishedDays(courseId));
    expect(courseProps.initialWorkspace.index.plan[0].lesson).not.toHaveProperty('sections');
    expect(plan.props.children.props.initialWorkspace).toEqual({ index });
    expect(resume.props.children.props.initialWorkspace).toEqual({ index });
  });

  it('fetches a single requested day and does not send other lesson bodies', async () => {
    const result = await request(true, '', 'day=2');
    expect(result.headers.get('cache-control')).toBe('private, no-store');
    expect(await result.json()).toEqual({ day: 2, lesson: canonical.lessons[1] });
    expect((await request(false, '', 'day=0')).status).toBe(400);
    expect((await request(false, '', 'day=31')).status).toBe(404);
  });

  it('serves only the requested Next.js day and keeps review IDs in the index', async () => {
    const indexResponse = await request(false, '', 'view=index', 'nextjs');
    expect(indexResponse.headers.get('cache-control')).toBe('public, max-age=60');
    const index = courseIndexSchema.parse(await indexResponse.json());
    expect(index.plan).toHaveLength(20);
    expect(index.plan[0]?.lesson.interview).toEqual({ id: nextCourse.lessons[0]?.interview?.id });
    expect(index.plan[0]?.lesson.questions).toEqual(nextCourse.lessons[0]?.questions.map(({ id }) => ({ id })));
    expect(index.plan[0]?.lesson).not.toHaveProperty('sections');
    expect(index.plan[0]?.lesson).not.toHaveProperty('practice');

    const lesson = await request(false, '', 'day=2', 'nextjs');
    const deliveredLesson = await lesson.json();
    expect(deliveredLesson).toEqual(courseDayDelivery(nextCourse, 2, false));
    expect(deliveredLesson.lesson).not.toHaveProperty('practice');
    const practice = await request(true, '', 'day=2', 'nextjs');
    expect(practice.headers.get('cache-control')).toBe('private, no-store');
    expect(courseDayDeliverySchema.parse(await practice.json())).toEqual({
      day: 2, lesson: nextCourse.lessons[1],
    });
    expect((await request(false, '', 'day=21', 'nextjs')).status).toBe(404);
    expect((await request(false, '', 'day=1&day=2', 'nextjs')).status).toBe(400);
  });

  it('serves a compact index and a single scheduled lesson for every imported course', async () => {
    const { loadLocalCourseContent } = await vi.importActual<typeof import('@/lib/courses/content')>(
      '@/lib/courses/content',
    );
    mocks.load.mockImplementation(loadLocalCourseContent);
    for (const id of COURSE_IDS) {
      if (id === 'react') continue;
      const indexResponse = await request(false, '', 'view=index', id);
      expect(indexResponse.status, id).toBe(200);
      const index = courseIndexSchema.parse(await indexResponse.json());
      expect(index.plan, id).toHaveLength(coursePublishedDays(id));
      const last = index.plan.at(-1)!;
      expect(last.lesson, id).not.toHaveProperty('sections');
      const lessonResponse = await request(true, '', `day=${last.day}`, id);
      expect(lessonResponse.status, id).toBe(200);
      const body: unknown = await lessonResponse.json();
      expect(body, id).not.toHaveProperty('lessons');
      const selected = courseDayDeliverySchema.parse(body);
      expect(selected.day, id).toBe(last.day);
      expect(selected.lesson.id, id).toBe(last.lesson.id);
      expect(selected.lesson.sections.length, id).toBeGreaterThan(0);
    }
  });

  it('keeps unscheduled CSS references available without delivering their lesson bodies in the index', async () => {
    const id = 'sass-variables-nesting';
    const index = courseIndex(cssCourse);
    expect(index.referenceIds).toContain(id);
    expect(index.plan).toHaveLength(30);
    const reference = await request(false, '', `day=1&lesson=${id}`, 'css');
    expect(reference.status).toBe(200);
    const selected = courseDayDeliverySchema.parse(await reference.json());
    expect(selected.lesson.id).toBe(id);
    expect(selected.lesson.sections).toEqual(cssCourse.lessons.find((lesson) => lesson.id === id)?.sections);
    expect((await request(false, '', 'day=1&lesson=css-day-02', 'css')).status).toBe(404);
  });

  it.each([
    ['html', 'view=index'],
    ['html', 'day=1&practice=1'],
    ['nextjs', 'view=index'],
    ['nextjs', 'day=2&practice=1'],
  ])('blocks paid %s delivery (%s) before loading content', async (courseId, query) => {
    mocks.paidCourse = courseId;
    const guest = await request(false, '', query, courseId);
    expect(guest.status).toBe(401);
    const starter = await request(false, 'verified', query, courseId);
    expect(starter.status).toBe(403);
    for (const denied of [guest, starter]) {
      expect(denied.headers.get('cache-control')).toBe('private, no-store');
      expect(await denied.json()).not.toHaveProperty('lesson');
    }
    expect(mocks.load).not.toHaveBeenCalled();
  });

  it('keeps an authorized paid index and lesson out of shared caches', async () => {
    mocks.paidCourse = 'nextjs';
    mocks.membership.mockResolvedValue({ available: true, tier: 'pro' });
    const index = await request(false, 'verified', 'view=index', 'nextjs');
    const day = await request(true, 'verified', 'day=2', 'nextjs');
    for (const response of [index, day]) {
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('private, no-store');
    }
    expect(courseIndexSchema.parse(await index.json()).plan).toHaveLength(20);
    expect(courseDayDeliverySchema.parse(await day.json()).lesson.id).toBe(nextCourse.lessons[1].id);
  });

  it('keeps a restricted HTML day out of the initial page payload', async () => {
    mocks.paidCourse = 'html';
    const CoursePage = (await import('@/app/courses/[courseId]/[section]/page')).default;
    const page = await CoursePage({
      params: Promise.resolve({ courseId: 'html', section: 'home' }),
      searchParams: Promise.resolve({ day: '1' }),
    });
    expect(page.props.children.props.initialContent).toBeUndefined();
    expect(page.props.children.props.initialWorkspace).toBeUndefined();
    expect(mocks.load).not.toHaveBeenCalled();
  });
});
