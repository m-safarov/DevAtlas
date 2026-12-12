// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as webhook, buildTelegramReply, buildTelegramView, resolveBotLang } from '@/app/api/integrations/telegram/webhook/route';
import { DEFAULT_LOCALE, LOCALES } from '@/lib/locale';
import { GET as resume } from '@/app/api/learning/continue/route';
import { loadCourseContent } from '@/lib/courses/content';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { courseMonthPlan } from '@/lib/courses/plan';
import { telegramScreen } from '@/lib/integrations/telegram-continue';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Telegram webhook resume menu', () => {
  it.each(LOCALES)('uses the course catalog count in %s', (lang) => {
    expect(buildTelegramView({ view: 'courses', lang, origin: 'https://devatlas.example' }).text)
      .toContain('· ' + COURSE_CATALOG.length + ' ');
  });

  it('opens notification preferences without claiming any setting was changed', () => {
    const origin = 'https://devatlas-fixture.example';
    const reply = buildTelegramReply('/remind', origin, '', true, 'en');
    expect(reply.text).toContain('choose which notifications');
    expect(reply.buttons).toContainEqual([{
      text: 'Notification settings',
      web_app: { url: origin + '/telegram/continue?lang=en&screen=%2Fsettings%23telegram' },
    }]);
  });

  it('selects only known workspace screens and defaults an invalid screen to the catalog', () => {
    expect(telegramScreen('/plans')).toBe('/plans');
    expect(telegramScreen('/courses')).toBe('/courses');
    expect(telegramScreen('/settings#telegram')).toBe('/settings#telegram');
    expect(telegramScreen(undefined)).toBeNull();
    expect(telegramScreen(['/plans', '/courses'])).toBe('/courses');
    expect(telegramScreen('https://outside.example')).toBe('/courses');
  });

  it('maps Telegram language tags to supported languages and falls back for unknown codes', () => {
    for (const language of LOCALES) expect(resolveBotLang(language.toUpperCase() + '-XX')).toBe(language);
    for (const language of [undefined, null, 'fr', 'tgx', '']) expect(resolveBotLang(language)).toBe(DEFAULT_LOCALE);
  });

  it('authenticates /start and delivers the localized Mini App button after language selection', async () => {
    const origin = 'https://devatlas-preview.example';
    const secret = 'fixture-webhook-verifier';
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', origin);
    vi.stubEnv('TELEGRAM_WEBHOOK_SECRET', secret);
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'intentionally-invalid-bot-fixture');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    const delivered: { method: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      expect(url.origin).toBe('https://api.telegram.org');
      delivered.push({ method: url.pathname.split('/').at(-1)!, body: await request.json() });
      return Response.json({ ok: true });
    });

    const chat = { id: 10001, type: 'private' };
    const from = { first_name: 'Fixture <A>', language_code: 'en' };
    const send = (body: unknown, proof?: string) => webhook(new Request(
      origin + '/api/integrations/telegram/webhook',
      {
        method: 'POST',
        headers: proof ? { 'X-Telegram-Bot-Api-Secret-Token': proof } : {},
        body: JSON.stringify(body),
      },
    ));

    const start = { message: { chat, from, text: '/start' } };
    expect((await send(start)).status).toBe(401);
    expect((await send(start, 'fixture-webhook-rejected')).status).toBe(401);
    expect(delivered).toHaveLength(0);
    const opened = await send(start, secret);
    expect(opened.status).toBe(200);
    expect(await opened.json()).toMatchObject({ sent: true });
    expect(delivered[0].method).toBe('sendPhoto');
    expect(delivered[0].body.caption).toContain('Fixture &lt;A&gt;');
    expect(delivered[0].body.reply_markup).toEqual({
      inline_keyboard: [
        [{ text: '🇷🇺 Русский', callback_data: 'lang:ru' }, { text: '🇹🇯 Тоҷикӣ', callback_data: 'lang:tg' }],
        [{ text: '🇬🇧 English', callback_data: 'lang:en' }],
      ],
    });

    for (const [lang, text] of [
      ['ru', 'Продолжить урок'], ['tg', 'Идомаи дарс'], ['en', 'Continue lesson'],
    ]) {
      const result = await send({
        callback_query: {
          id: 'fixture-callback', from, data: 'lang:' + lang, message: { message_id: 1, chat, photo: [{}] },
        },
      }, secret);
      expect(result.status).toBe(200);
      expect(delivered.slice(-2).map(({ method }) => method)).toEqual(
        ['answerCallbackQuery', 'editMessageCaption'],
      );
      const { reply_markup } = delivered.at(-1)!.body as { reply_markup: { inline_keyboard: unknown[][] } };
      expect(reply_markup.inline_keyboard.flat()).toContainEqual({
        text,
        web_app: { url: origin + '/telegram/continue?lang=' + lang },
      });
      expect(reply_markup.inline_keyboard[0][0]).toMatchObject({
        web_app: { url: origin + '/telegram/continue?lang=' + lang + '&screen=%2Fcourses' },
      });
    }

    for (const data of ['lang:tg:friend77', 'view:courses:tg', 'view:courses:xx', 'lang:xx', 'lang:tg:!']) {
      const result = await send({
        callback_query: { id: 'fixture-language', from, data, message: { message_id: 1, chat } },
      }, secret);
      const accepted = data === 'lang:tg:friend77' || data === 'view:courses:tg';
      expect(await result.json()).toEqual(accepted
        ? { ok: true, callback: data, lang: 'tg' }
        : { ok: true, ignored: true });
      expect(delivered.at(-1)!.method).toBe(accepted ? 'editMessageText' : 'answerCallbackQuery');
    }

    const group = { id: -10001, type: 'group' };
    expect((await send({
      callback_query: {
        id: 'fixture-group-callback', from, data: 'lang:en', message: { message_id: 1, chat: group },
      },
    }, secret)).status).toBe(200);
    const { reply_markup } = delivered.at(-1)!.body as { reply_markup: { inline_keyboard: unknown[][] } };
    expect(reply_markup.inline_keyboard.flat()).toContainEqual({
      text: 'Continue lesson',
      url: origin + '/telegram/continue?lang=en',
    });
  });
});

const learnerIds = {
  a: '11111111-1111-4111-8111-111111111111',
  b: '22222222-2222-4222-8222-222222222222',
};
const fixtureBase = 'http://127.0.0.1:38302';

function fakeProgressBackend(rows: Partial<Record<keyof typeof learnerIds, unknown>>) {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', fixtureBase);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'intentionally-invalid-public-fixture');
  vi.stubEnv('DEVATLAS_COURSE_RELEASE', '');
  const progressReads: string[] = [];
  const backend = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    expect(url.origin).toBe(fixtureBase);
    const bearer = req.headers.get('authorization');
    const learner = bearer === 'Bearer fixture-learner-a' ? 'a' : bearer === 'Bearer fixture-learner-b' ? 'b' : null;
    if (!learner) return Response.json({ message: 'Invalid session' }, { status: 401 });
    const id = learnerIds[learner];
    if (url.pathname === '/auth/v1/user')
      return Response.json({ id, role: 'authenticated', app_metadata: {}, user_metadata: {} });
    if (url.pathname === '/rest/v1/rpc/react_mentor_session_allowed') return Response.json(true);
    if (url.pathname === '/rest/v1/react_mentor_progress') {
      const filter = url.searchParams.get('user_id');
      expect(filter).toBe('eq.' + id);
      progressReads.push(id);
      return Response.json(rows[learner] ? [{ data: rows[learner] }] : []);
    }
    throw new Error('Unexpected request to fixture backend');
  });
  vi.stubGlobal('fetch', backend);
  return { backend, progressReads };
}

const continueUrl = 'https://devatlas.example/api/learning/continue';
const continueFor = (learner: keyof typeof learnerIds, query = '') =>
  resume(new Request(continueUrl + query, { headers: { Authorization: 'Bearer fixture-learner-' + learner } }));

describe('server lesson continuation', () => {
  it('requires a DevAtlas session even when a request includes Telegram launch parameters', async () => {
    const { backend } = fakeProgressBackend({});
    const response = await resume(new Request(continueUrl + '?tgWebAppData=fixture', {
      headers: { 'X-Telegram-Username': 'fixture_learner' },
    }));
    expect(response.status).toBe(401);
    expect(backend).not.toHaveBeenCalled();
  });

  it('resumes an unfinished lesson and isolates two accounts by verified user id', async () => {
    const [first, second] = courseMonthPlan((await loadCourseContent('html')).lessons);
    const { progressReads } = fakeProgressBackend({
      a: {
        courseChosen: true,
        selectedCourse: 'html',
        courses: {
          html: {
            completedTopics: [first.lesson.id, second.lesson.id],
            confirmedDays: [String(first.day)],
            drafts: { 'selected-day-v3': String(second.day) },
          },
        },
      },
    });

    const a = await continueFor('a', '?user_id=' + learnerIds.b);
    expect(a.headers.get('cache-control')).toBe('private, no-store');
    expect(await a.json()).toEqual({ href: '/courses/html/home?day=' + second.day });
    expect(await (await continueFor('b', '?user_id=' + learnerIds.a)).json()).toEqual({ href: '/courses' });
    expect(progressReads).toEqual([learnerIds.a, learnerIds.b]);
  });

  it('resolves the signed-in learner’s HTML lesson when stored course delivery is unavailable', async () => {
    fakeProgressBackend({ a: { courseChosen: true, selectedCourse: 'html' } });
    vi.stubEnv('DEVATLAS_COURSE_RELEASE', 'a'.repeat(64));
    const result = await continueFor('a');
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ href: '/courses/html/home?day=1' });
  });

  it('opens the next unconfirmed React day after a saved submission', async () => {
    fakeProgressBackend({
      b: {
        courseChosen: true,
        selectedCourse: 'react',
        drafts: { 'react-selected-day': '1:1' },
        confirmedDays: ['1:1'],
        daySubmissions: {
          'react-month-1-day-1': { day: 1, date: '2026-01-01', score: 100, answers: [] },
        },
      },
    });
    expect(await (await continueFor('b')).json()).toEqual({ href: '/home?month=1&day=2' });
  });

  it('opens the catalog when an active course has been hidden or removed', async () => {
    fakeProgressBackend({
      a: { courseChosen: true, selectedCourse: 'html', courseVisibility: { html: { hidden: true, at: 10 } } },
      b: { courseChosen: true, selectedCourse: 'retired-fixture-course' },
    });
    expect(await (await continueFor('a')).json()).toEqual({ href: '/courses' });
    expect(await (await continueFor('b')).json()).toEqual({ href: '/courses' });
  });
});
