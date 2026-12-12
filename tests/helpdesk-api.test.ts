// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { GET, PUT } from '@/app/api/projects/helpdesk/route';
import { HELPDESK_CHAPTERS } from '@/content/projects/helpdesk';

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  server: vi.fn(),
  membership: vi.fn(),
  read: vi.fn(),
  owner: vi.fn(),
  admin: vi.fn(),
  write: vi.fn(),
  saved: vi.fn(),
}));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.server }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: mocks.admin }));

const first = HELPDESK_CHAPTERS.find((chapter) => chapter.plan === 'start')!;
const operations = HELPDESK_CHAPTERS.find((chapter) => chapter.plan === 'ultra')!;
const userId = '11111111-1111-4111-8111-111111111111';
const link = 'https://github.com/learner/helpdesk';
const timestamp = '2026-12-01T00:00:00.000Z';
const endpoint = 'https://devatlas.test/api/projects/helpdesk';
const authorization = { Authorization: 'Bearer learner-token' };

function draft(chapterId: string = first.id) {
  return { chapterId, url: link, notes: 'Recorded the API cases.', checks: [0] };
}

function stored(chapterId: string = first.id) {
  return {
    chapter_id: chapterId,
    url: link,
    notes: draft().notes,
    checks: [0],
    updated_at: timestamp,
  };
}

function setMembership(tier: 'pro' | 'expert', expiresAt = '2099-01-01T00:00:00.000Z') {
  mocks.membership.mockResolvedValue({ data: { tier, expires_at: expiresAt }, error: null });
}

function submit(body: unknown) {
  return PUT(
    new Request(endpoint, { method: 'PUT', headers: authorization, body: JSON.stringify(body) }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ id: userId });
  mocks.owner.mockReturnValue({ in: mocks.read });
  mocks.membership.mockResolvedValue({ data: null, error: null });
  mocks.read.mockImplementation((_column: string, ids: string[]) => ({
    data: HELPDESK_CHAPTERS.filter((chapter) => ids.includes(chapter.id)).map((chapter) =>
      stored(chapter.id),
    ),
    error: null,
  }));
  mocks.server.mockReturnValue({
    from: (table: string) => ({
      select: (columns: string) => {
        if (table === 'devatlas_helpdesk_evidence') return { eq: mocks.owner };
        expect(table).toBe('react_mentor_effective_memberships');
        expect(columns).toBe('tier,expires_at');
        return {
          eq: (column: string, value: string) => {
            expect([column, value]).toEqual(['user_id', userId]);
            return { maybeSingle: mocks.membership };
          },
        };
      },
    }),
  });
  mocks.saved.mockResolvedValue({ data: stored(), error: null });
  mocks.write.mockReturnValue({ select: () => ({ single: mocks.saved }) });
  mocks.admin.mockReturnValue({ from: () => ({ upsert: mocks.write }) });
});

it('keeps durable checklist indexes aligned across the three lesson languages', () => {
  expect(new Set(HELPDESK_CHAPTERS.map((chapter) => chapter.id)).size).toBe(
    HELPDESK_CHAPTERS.length,
  );
  for (const { content } of HELPDESK_CHAPTERS) {
    expect(content.en.checks.length).toBeGreaterThan(0);
    expect(content.en.checks.length).toBeLessThanOrEqual(32);
    expect(content.ru.checks).toHaveLength(content.en.checks.length);
    expect(content.tg.checks).toHaveLength(content.en.checks.length);
  }
});

it('requires verified sign-in and an active paid plan', async () => {
  expect((await GET(new Request(endpoint))).status).toBe(401);
  expect((await GET(new Request(endpoint, { headers: authorization }))).status).toBe(403);
  setMembership('expert', '2000-01-01T00:00:00.000Z');
  expect((await submit(draft())).status).toBe(403);
  mocks.user.mockResolvedValue(null);
  expect((await submit(draft())).status).toBe(401);
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.write).not.toHaveBeenCalled();
});

it('returns localized base examples to Pro without Ultra chapters or evidence', async () => {
  setMembership('pro');
  const response = await GET(new Request(`${endpoint}?locale=tg`, { headers: authorization }));
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  const data = await response.json();
  expect(data.plan).toBe('pro');
  expect(data.chapters).toContainEqual({
    id: first.id,
    hint: first.content.tg.hint,
    example: first.example,
    minutes: first.minutes,
  });
  expect(data.chapters.map(({ id }: { id: string }) => id)).not.toContain(operations.id);
  expect(data.evidence.map(({ chapterId }: { chapterId: string }) => chapterId)).not.toContain(
    operations.id,
  );
  expect(mocks.server).toHaveBeenCalledWith('Bearer learner-token');
  expect(mocks.owner).toHaveBeenCalledWith('user_id', userId);
  expect(mocks.read).toHaveBeenCalledWith(
    'chapter_id',
    HELPDESK_CHAPTERS.filter((chapter) => chapter.plan === 'start').map((chapter) => chapter.id),
  );
  expect((await submit(draft(operations.id))).status).toBe(403);
  expect(mocks.write).not.toHaveBeenCalled();
});

it('includes the full localized operations chapters for Ultra and allows saving them', async () => {
  setMembership('expert');
  const response = await GET(new Request(`${endpoint}?locale=ru`, { headers: authorization }));
  const data = await response.json();
  expect(data.plan).toBe('ultra');
  expect(data.chapters).toContainEqual({
    id: operations.id,
    hint: operations.content.ru.hint,
    example: operations.example,
    minutes: operations.minutes,
    content: operations.content.ru,
  });
  mocks.saved.mockResolvedValue({ data: stored(operations.id), error: null });
  const saved = await submit(draft(operations.id));
  expect(saved.status).toBe(200);
  expect(await saved.json()).toMatchObject({ evidence: { chapterId: operations.id } });
});

it('normalizes HTTPS links and writes only to the authenticated learner', async () => {
  setMembership('pro');
  const submission = { ...draft(), url: ' HTTPS://GITHUB.COM/learner/helpdesk ', checks: [0, 0] };
  const response = await submit(submission);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ evidence: { ...draft(), updatedAt: timestamp } });
  expect(mocks.write).toHaveBeenCalledWith(
    {
      user_id: userId,
      chapter_id: first.id,
      url: link,
      notes: draft().notes,
      checks: [0],
      updated_at: expect.any(String),
    },
    { onConflict: 'user_id,chapter_id' },
  );
  expect((await submit({ ...submission, url: '' })).status).toBe(200);
  expect(mocks.write).toHaveBeenLastCalledWith(
    expect.objectContaining({ url: '' }),
    expect.anything(),
  );
});

it('declines forged identities, unsafe links, oversized bodies and invalid checklist indexes', async () => {
  setMembership('expert');
  expect((await submit({ ...draft(), userId: 'another-user' })).status).toBe(400);
  expect((await submit({ ...draft(), url: 'http://github.com/learner/helpdesk' })).status).toBe(
    400,
  );
  expect((await submit({ ...draft(), url: 'https://user:secret@example.test/' })).status).toBe(400);
  expect((await submit({ ...draft(), checks: [first.content.en.checks.length] })).status).toBe(400);
  expect((await submit({ ...draft(), notes: 'x'.repeat(16_384) })).status).toBe(413);
  expect((await submit(draft('unknown-chapter'))).status).toBe(404);
  expect((await GET(new Request(`${endpoint}?locale=xx`, { headers: authorization }))).status).toBe(
    400,
  );
  expect(mocks.write).not.toHaveBeenCalled();
});

it('keeps missing migrations or a failed database write visibly unavailable', async () => {
  setMembership('pro');
  mocks.read.mockResolvedValue({ data: null, error: {} });
  mocks.saved.mockResolvedValue({ data: null, error: {} });
  expect((await GET(new Request(endpoint, { headers: authorization }))).status).toBe(503);
  expect((await submit(draft())).status).toBe(503);
  expect(mocks.read).toHaveBeenCalledOnce();
  expect(mocks.saved).toHaveBeenCalledOnce();
});
