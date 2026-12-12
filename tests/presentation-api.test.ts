// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/learning/presentation/route';
import { LEARNING_TOPICS, questionsForTopic } from '@/content/course';
import { makeSnapshot } from '@/lib/courses/editor-fields';
import * as revisions from '@/lib/courses/published-revisions';
import { reactTopicRecord } from '@/lib/courses/react-revisions';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { loadCourseContent } from '@/lib/courses/content';
import { courseDayDelivery, courseIndex } from '@/lib/courses/delivery';
import { reactMonthDays } from '@/lib/react-plan';
import type { LessonSlide } from '@/lib/learning/presentation';
import type { ContentLanguage } from '@/lib/translate';
import { LOCALES } from '@/lib/locale';

vi.mock('@/lib/courses/course-storage', () => ({ getCourseRelease: async () => null }));
vi.mock('@/lib/supabase/server', () => ({
  getSupabaseServerClient: (authorization?: string) => {
    const account = authorization?.split(' ')[1];
    return {
      auth: {
        getUser: async (fixture: string) => ({
          data: { user: fixture === account && account !== 'unknown' && {
            id: account,
            app_metadata: { provider: 'email' },
            user_metadata: { tier: 'expert', role: 'admin' },
          } },
          error: null,
        }),
      },
      rpc: async (name: string) => ({
        data: name === 'react_mentor_session_allowed' && account !== 'mfa',
        error: null,
      }),
      from: (table: string) => ({
        select: () => ({
          eq: (column: string, id: string) => ({
            maybeSingle: async () => {
              if (id !== account || column !== 'user_id' || table !== 'react_mentor_effective_memberships')
                throw new Error('Unexpected membership lookup');
              if (account === 'unavailable') return { error: { message: 'Fixture unavailable' } };
              if (account === 'start') return { data: null, error: null };
              return {
                data: {
                  tier: account === 'ultra' ? 'expert' : 'pro',
                  expires_at: new Date(account === 'expired' ? 0 : Date.now() + 60_000).toISOString(),
                },
                error: null,
              };
            },
          }),
        }),
      }),
    };
  },
}));

function request(course: string, lesson: string, lang: string, account?: string) {
  const query = new URLSearchParams({ course, lesson, lang });
  return new Request(`http://localhost/api/learning/presentation?${query}`, {
    headers: account ? { authorization: `Bearer ${account}` } : {},
  });
}

async function slidesFor(course: string, lesson: string, lang: ContentLanguage) {
  const response = await GET(request(course, lesson, lang, 'ultra'));
  expect(response.status, `${course}/${lesson}/${lang}`).toBe(200);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  return ((await response.json()) as { slides: LessonSlide[] }).slides;
}

function assertComplete(slides: LessonSlide[], label: string, lang: ContentLanguage) {
  const actual = new Set(slides.map(({ kind }) => kind));
  for (const kind of ['explanation', 'example', 'mistake', 'practice'] as const)
    expect(actual.has(kind), `${label}/${lang}: ${kind}`).toBe(true);

  for (const slide of slides) {
    const context = `${label}/${lang}: ${slide.kind}`;
    switch (slide.kind) {
      case 'explanation':
        expect(slide.title.trim() && slide.paragraphs.every((part) => part.trim()), context).toBeTruthy();
        expect(slide.paragraphs.length, context).toBeGreaterThan(0);
        expect([slide.titleLanguage, slide.bodyLanguage], context).toEqual([lang, lang]);
        break;
      case 'example':
        if ('code' in slide) {
          expect(slide.code.trim(), context).toBeTruthy();
          if (slide.output) expect(slide.output.language, context).toBe(lang);
        } else {
          expect(slide.text.trim(), context).toBeTruthy();
          expect(slide.language, context).toBe(lang);
        }
        break;
      case 'mistake':
        expect(slide.text.trim(), context).toBeTruthy();
        expect(slide.language, context).toBe(lang);
        if (slide.correction) expect(slide.correction).not.toBe(slide.text);
        break;
      case 'check':
        expect(slide.question.trim() && slide.answer.trim(), context).toBeTruthy();
        expect([slide.questionLanguage, slide.answerLanguage], context).toEqual([lang, lang]);
        break;
      default:
        expect(slide.steps.length && slide.steps.every((step) => step.trim()), context).toBeTruthy();
        expect(slide.language, context).toBe(lang);
    }
  }
}

describe('lesson presentation API', () => {
  it('uses published React text in slides without mutating the original checks or practice', async () => {
    const topic = LEARNING_TOPICS[0];
    const questions = questionsForTopic(topic.id);
    const lesson = reactTopicRecord(topic, [], 'lesson');
    const quiz = reactTopicRecord(topic, questions, 'quiz');
    const practice = reactTopicRecord(topic, [], 'practice');
    const question = questions.find((item) => item.explanation.trim() && item.options.length > 1)!;
    const before = await slidesFor('react', topic.id, 'en');
    const read = vi.spyOn(revisions, 'publishedRevisions').mockResolvedValue([
      { record_id: lesson.id, published: makeSnapshot(lesson.fields, {
        'title.en': 'Edited heading', 'section.0.text.en': 'Updated paragraph.',
      }) },
      { record_id: quiz.id, published: makeSnapshot(quiz.fields, {
        [question.id + '.question.en']: 'Revised check?', [question.id + '.explanation.en']: 'Revised notes',
      }) },
      { record_id: practice.id, published: makeSnapshot(practice.fields, {
        [practice.exercises[2][0].id + '.task.en']: 'Edited practice',
      }) },
    ]);
    try {
      const slides = await slidesFor('react', topic.id, 'en');
      expect(slides[0]).toMatchObject({ kind: 'goals', steps: ['Edited heading'] });
      expect(slides[1]).toMatchObject({ kind: 'explanation', paragraphs: ['Updated paragraph.'] });
      expect(slides.find((item) => item.kind === 'check')).toEqual({
        ...before.find((item) => item.kind === 'check'), question: 'Revised check?', feedback: 'Revised notes',
      });
      expect(slides.find((item) => item.kind === 'practice')).toMatchObject({
        steps: expect.arrayContaining(['Edited practice']),
      });
      expect(read).toHaveBeenCalledTimes(1);
    } finally {
      read.mockRestore();
    }
    expect(await slidesFor('react', topic.id, 'en')).toEqual(before);
  });
  it.each([
    [undefined, 401, 'authentication_required'],
    ['unknown', 401, 'authentication_required'],
    ['mfa', 401, 'authentication_required'],
    ['start', 403, 'membership_required'],
    ['expired', 403, 'membership_required'],
    ['unavailable', 503, 'service_unavailable'],
  ])('denies presentation data for the %s fixture', async (account, status, error) => {
    const response = await GET(request('html', 'html-user-table', 'en', account));
    expect(response.status).toBe(status);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ error, ...(status === 403 ? { requiredPlan: 'pro' } : {}) });
  });

  it('allows Pro on a published reference and applies any Ultra course gate', async () => {
    const open = await GET(request('html', 'html-user-table', 'en', 'pro'));
    expect(open.status).toBe(200);
    const { slides } = await open.json();
    expect(slides).toContainEqual(expect.objectContaining({
      kind: 'explanation', title: 'A searchable users table',
    }));
    const paid = COURSE_CATALOG.find(({ accessTier }) => accessTier === 'expert');
    if (paid && paid.id !== 'react') {
      const { plan } = courseIndex(await loadCourseContent(paid.id));
      const response = await GET(request(paid.id, plan[0].lesson.id, 'en', 'pro'));
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: 'membership_required', requiredPlan: 'ultra' });
    }
  });

  it('rejects invalid selectors and excludes missing lessons and attachments', async () => {
    const invalid = await GET(request('react', 'topic-1', 'es', 'ultra'));
    expect(invalid.status).toBe(400);
    const duplicate = new URL(request('html', 'html-user-table', 'en').url);
    duplicate.searchParams.append('lesson', 'html-user-actions');
    expect((await GET(new Request(duplicate))).status).toBe(400);

    const content = await loadCourseContent('html');
    for (const lesson of ['unpublished-fixture', ...content.files.map(({ id }) => id)]) {
      const response = await GET(request('html', lesson, 'en', 'ultra'));
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: 'lesson_not_found' });
    }
  });

  it('opens every published scheduled, reference and React topic deck in RU/TG/EN', async () => {
    const reactDays = [1, 2].flatMap(reactMonthDays);
    const reactTopics = new Set([...reactDays.flatMap(({ topics }) => topics), ...LEARNING_TOPICS]);
    let days = reactDays.length;
    let references = 0;
    let responses = 0;
    for (const topic of reactTopics) {
      for (const language of LOCALES) {
        assertComplete(await slidesFor('react', topic.id, language), `react/${topic.id}`, language);
        responses++;
      }
    }
    for (const { id } of COURSE_CATALOG) {
      if (id === 'react') continue;
      const content = await loadCourseContent(id);
      const { plan, referenceIds = [] } = courseIndex(content);
      expect(plan.length, id).toBeGreaterThan(0);
      days += plan.length;
      references += referenceIds.length;
      for (const lessonId of referenceIds) {
        expect(courseDayDelivery(content, plan[0].day, false, lessonId)?.lesson.id).toBe(lessonId);
      }
      for (const lessonId of [...plan.map(({ lesson }) => lesson.id), ...referenceIds]) {
        for (const language of LOCALES) {
          assertComplete(await slidesFor(id, lessonId, language), `${id}/${lessonId}`, language);
          responses++;
        }
      }
    }
    console.info('Presentation inventory', {
      courses: COURSE_CATALOG.length, days, references, reactTopics: reactTopics.size, responses,
    });
  }, 35_000);
});
