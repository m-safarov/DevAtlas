// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/api/admin/content/[courseId]/route';
import { GET as history } from '@/app/api/admin/content-history/route';
import { courseRecord } from '@/lib/courses/course-revision';
import { digestFields } from '@/lib/courses/editor-fields';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  client: vi.fn(),
  requireLevel: vi.fn(),
  invalidate: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({
  getSupabaseServerClient: () => ({
    auth: { getUser: mocks.auth, mfa: { getAuthenticatorAssuranceLevel: mocks.requireLevel } },
  }),
}));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: mocks.client }));
vi.mock('@/lib/courses/course-storage', () => ({ getCourseRelease: async () => null }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.invalidate }));

const staff = {
  id: '00000000-0000-4000-8000-000000000001',
  email_confirmed_at: '2026-10-01T00:00:00Z',
  app_metadata: { app_owner: true },
};
const context = { params: Promise.resolve({ courseId: 'html' }) };
const query = {
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  range: vi.fn(),
  limit: vi.fn(),
  single: vi.fn(),
};
const store = { from: vi.fn(() => query), rpc: vi.fn() };
const base = digestFields(courseRecord('html').fields);
const fields = { 'title.ru': 'Новое название' };
const request = (search = '', data?: unknown) =>
  new Request('https://example.test/api/admin/content/html' + search, {
    method: data ? 'POST' : 'GET',
    headers: { authorization: 'Bearer fixture' },
    body: data ? JSON.stringify(data) : undefined,
  });
const post = (action: string, changes = {}) =>
  POST(request('', { action, base, record: 'course', expected: 2, fields, ...changes }), context);
const user = (value: unknown) =>
  mocks.auth.mockResolvedValue({ data: { user: value }, error: null });

beforeEach(() => {
  vi.stubEnv('DEVATLAS_CONTENT_REVISIONS', '1');
  vi.clearAllMocks();
  user(staff);
  mocks.requireLevel.mockResolvedValue({ data: { currentLevel: 'aal2' }, error: null });
  mocks.client.mockReturnValue(store);
  store.rpc.mockResolvedValue({ data: 3, error: null });
  query.limit.mockResolvedValue({ data: [{ revision: 2, operation: 'save' }], error: null });
  query.single.mockResolvedValue({ data: { snapshot: { base, fields } }, error: null });
  query.range.mockResolvedValue({ data: [], count: 0, error: null });
});
afterEach(() => vi.unstubAllEnvs());

describe('course editor API', () => {
  it('requires a verified staff identity and two factors even for draft history', async () => {
    for (const actor of [
      { ...staff, app_metadata: {}, user_metadata: { app_owner: true } },
      { ...staff, is_anonymous: true },
      { ...staff, email_confirmed_at: null },
      { ...staff, banned_until: '2099-01-01T00:00:00Z' },
    ]) {
      user(actor);
      expect((await GET(request(), context)).status).toBe(403);
      expect((await history(request())).status).toBe(403);
      expect((await post('publish')).status).toBe(403);
    }
    user(staff);
    mocks.requireLevel.mockResolvedValue({ data: { currentLevel: 'aal1' }, error: null });
    expect(await (await post('publish')).json()).toEqual({ error: 'mfa_required' });
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it('allows administrators to inspect the current draft but reserves every edit for the owner', async () => {
    user({ ...staff, app_metadata: { app_role: 'admin' } });
    const response = await GET(request(), context);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toMatchObject({
      base,
      expected: 2,
      fields,
      overrides: fields,
      sourceChanged: false,
      canEdit: false,
    });
    for (const action of ['preview', 'save', 'publish', 'restore']) {
      const denied = await post(action);
      expect(denied.status).toBe(403);
      expect(await denied.json()).toEqual({ error: 'owner_required' });
    }
    expect(store.rpc).not.toHaveBeenCalled();
  });

  it('disables all reads and writes on an unconfigured deployment', async () => {
    vi.stubEnv('DEVATLAS_CONTENT_REVISIONS', '0');
    expect((await GET(request(), context)).status).toBe(503);
    expect((await history(request())).status).toBe(503);
    expect((await post('save')).status).toBe(503);
    expect(mocks.client).not.toHaveBeenCalled();
  });

  it('never mixes invalid stored fields with source data and rejects ambiguous selectors', async () => {
    query.single.mockResolvedValue({
      data: { snapshot: { base, fields: { id: 'other', ...fields } } },
    });
    expect(await (await GET(request(), context)).json()).toMatchObject({
      sourceChanged: true,
      fields: courseRecord('html').fields,
      overrides: {},
    });
    for (const search of [
      '?day=1&day=2',
      '?day=0',
      '?day=oops',
      '?record=course&record=course',
      '?record=',
      '?day=1&record=course',
      '?day=01',
    ])
      expect((await GET(request(search), context)).status).toBe(400);
    expect((await history(request('?page=1&page=3'))).status).toBe(400);
  });

  it('opens an individual day by its record ID and keeps the course history private', async () => {
    query.limit.mockResolvedValue({ data: [], error: null });
    const day = await (await GET(request('?day=1'), context)).json();
    expect(day).toMatchObject({
      id: expect.stringMatching(/^lesson\//),
      expected: 0,
      history: [],
      overrides: {},
      sourceChanged: false,
    });
    expect(
      await (await GET(request('?record=' + encodeURIComponent(day.id)), context)).json(),
    ).toEqual(day);
    const response = await history(request('?page=2'));
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ items: [], total: 0, page: 2, size: 20 });
    expect(query.range).toHaveBeenLastCalledWith(20, 39);
    expect(query.select).toHaveBeenLastCalledWith(
      'course_id,record_id,revision,operation,actor_id,created_at',
      { count: 'exact' },
    );
    query.range.mockRejectedValueOnce(new Error('store not reachable'));
    const unavailable = await history(request());
    expect(unavailable.status).toBe(503);
    expect(await unavailable.json()).toEqual({ error: 'unavailable' });
  });

  it('previews without persistence and rejects invalid changes before calling the database', async () => {
    expect(await (await post('preview')).json()).toEqual({
      fields: { ...courseRecord('html').fields, ...fields },
    });
    expect((await post('save', { fields: { id: 'wrong' } })).status).toBe(422);
    expect((await post('publish', { base: '1'.repeat(64) })).status).toBe(409);
    expect((await post('restore', { restore: 3 })).status).toBe(400);
    expect((await post('save', { restore: 1 })).status).toBe(400);
    expect((await post('publish', { fields: { 'title.en': 'x'.repeat(524289) } })).status).toBe(
      413,
    );
    expect(store.rpc).not.toHaveBeenCalled();
    expect(mocks.invalidate).not.toHaveBeenCalled();
  });

  it('saves privately, publishes only named overrides and restores from a server-side revision', async () => {
    expect(await (await post('save')).json()).toEqual({ revision: 3 });
    expect(mocks.invalidate).not.toHaveBeenCalled();
    expect(await (await post('publish')).json()).toEqual({ revision: 3 });
    expect(store.rpc).toHaveBeenLastCalledWith('devatlas_revise_content', {
      p_actor: staff.id,
      p_course: 'html',
      p_record: 'course',
      p_expected: 2,
      p_action: 'publish',
      p_snapshot: { base, fields },
      p_restore: null,
    });
    expect(mocks.invalidate).toHaveBeenCalledWith('/courses');
    expect(await (await post('restore', { restore: 0 })).json()).toEqual({ revision: 3 });
    expect(store.rpc).toHaveBeenLastCalledWith(
      'devatlas_revise_content',
      expect.objectContaining({
        p_snapshot: { base, fields: {} },
        p_restore: 0,
      }),
    );
  });

  it('reports conflicting versions, stale sources and a revoked owner without exposing database errors', async () => {
    for (const [code, message, status, error] of [
      ['40001', 'revision_conflict', 409, 'revision_conflict'],
      ['40001', 'source_changed', 409, 'source_changed'],
      ['42501', 'owner_required', 403, 'owner_required'],
      ['42P01', 'database detail', 503, 'unavailable'],
    ] as const) {
      store.rpc.mockResolvedValue({ error: { code, message } });
      const result = await post('restore', { restore: 1 });
      expect(result.status).toBe(status);
      expect(await result.json()).toEqual({ error });
    }
    expect(mocks.invalidate).not.toHaveBeenCalled();
  });

  it('reports an already committed revision even if cache invalidation fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      mocks.invalidate.mockImplementationOnce(() => {
        throw new Error('cache unavailable');
      });
      expect(await (await post('publish')).json()).toEqual({ revision: 3 });
      expect(store.rpc).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledOnce();
    } finally {
      warn.mockRestore();
    }
  });
});
