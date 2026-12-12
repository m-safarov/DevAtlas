// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import html from '@/content/courses/html.json';

const mocks = vi.hoisted(() => ({
  server: vi.fn(),
  user: vi.fn(),
  membership: vi.fn(),
  admin: vi.fn(),
  courseRelease: vi.fn(),
  downloadObject: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.server }));
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.user }));
vi.mock('@/lib/billing/entitlements', () => ({ serverMembership: mocks.membership }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: mocks.admin }));
vi.mock('@/lib/courses/course-storage', () => ({
  getCourseRelease: mocks.courseRelease,
  downloadCourseObject: mocks.downloadObject,
}));

import { featurePlanAccess } from '@/lib/practice/plan-access';

function request(path: string, body?: unknown, token = 'valid') {
  return new Request('http://localhost' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.server.mockReturnValue({});
  mocks.user.mockResolvedValue({ id: 'learner' });
  mocks.membership.mockResolvedValue({ tier: 'starter', available: true });
  mocks.courseRelease.mockResolvedValue(null);
});

describe('paid feature authorization', () => {
  const tutorAccess = async (incoming = request('/x')) => (await featurePlanAccess(incoming, 'aiTutor')).denial;

  it.each([
    [{ app_owner: true }, true],
    [{ app_role: 'admin' }, false],
  ] as const)('distinguishes a verified owner from a delegated admin (%o)', async (app_metadata, isOwner) => {
    mocks.user.mockResolvedValue({ id: 'staff', app_metadata, email_confirmed_at: '2026-10-02T00:00:00Z' });
    for (const feature of ['aiTutor', 'voiceAssistant'] as const) {
      expect(await featurePlanAccess(request('/x'), feature)).toEqual({
        denial: null,
        userId: 'staff',
        isPrivileged: true,
        isOwner,
      });
    }
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it.each([
    { app_metadata: { app_owner: true } },
    { app_metadata: { app_role: 'admin' }, email_confirmed_at: null },
    { app_metadata: { app_owner: true }, email_confirmed_at: '2026-10-02T00:00:00Z', is_anonymous: true },
  ])('requires a confirmed, non-anonymous staff account (%o)', async (identity) => {
    mocks.user.mockResolvedValue({ id: 'staff', ...identity });
    expect((await tutorAccess())?.status).toBe(403);
    expect(mocks.membership).toHaveBeenCalled();
  });

  it('never derives owner privileges from a purchased plan, profile metadata or request body', async () => {
    mocks.user.mockResolvedValue({ id: 'learner', user_metadata: { app_owner: true } });
    mocks.membership.mockResolvedValue({ tier: 'expert', available: true });
    expect(await featurePlanAccess(request('/x', { isOwner: true }), 'voiceAssistant')).toEqual({
      denial: null,
      userId: 'learner',
      isPrivileged: false,
      isOwner: false,
    });
  });

  it('refuses Start, guests and unknown sessions; lets Pro and Ultra through', async () => {
    expect((await tutorAccess())?.status).toBe(403);
    expect(await (await tutorAccess())!.json()).toEqual({
      error: 'membership_required',
      requiredPlan: 'pro',
    });
    expect((await tutorAccess(request('/x', undefined, '')))?.status).toBe(401);
    mocks.user.mockResolvedValueOnce(null);
    expect((await tutorAccess())?.status).toBe(401);
    mocks.membership.mockResolvedValueOnce({ tier: 'pro', available: true });
    expect(await tutorAccess()).toBeNull();
    mocks.membership.mockResolvedValueOnce({ tier: 'expert', available: true });
    expect(await tutorAccess()).toBeNull();
  });

  it('fails closed when the plan cannot be read, open only without accounts', async () => {
    mocks.membership.mockResolvedValueOnce({ tier: 'starter', available: false });
    expect((await tutorAccess())?.status).toBe(503);
    mocks.membership.mockRejectedValueOnce(new Error('offline'));
    expect((await tutorAccess())?.status).toBe(503);
    mocks.server.mockReturnValue(null);
    expect(await tutorAccess(request('/x', undefined, ''))).toBeNull();
  });
});

describe('free practice routes', () => {
  it('records verified HTML practice for a signed-in Start learner only for their own account', async () => {
    const submit = await import('@/app/api/practice/submit/route');
    const confirm = await import('@/app/api/practice/confirm/route');
    const submission = { courseId: 'html', lessonId: 'html-day-01', code: html.lessons[0].practice?.solution };
    const confirmation = { courseId: 'html', day: 1 };
    const rpc = vi.fn()
      .mockResolvedValueOnce({ data: [{ awarded_xp: 8 }], error: null })
      .mockResolvedValueOnce({ error: null });
    mocks.admin.mockReturnValue({
      rpc,
      from: () => ({
        select: () => ({
          eq: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      }),
    });
    expect((await submit.POST(request('/api/practice/submit', submission, ''))).status).toBe(401);
    expect((await confirm.POST(request('/api/practice/confirm', confirmation, ''))).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();

    const allowedSubmit = await submit.POST(request('/api/practice/submit', submission));
    expect(allowedSubmit.status).toBe(200);
    expect(await allowedSubmit.json()).toMatchObject({ verified: true, passed: true, awardedXp: 8 });
    expect(rpc).toHaveBeenCalledWith('react_mentor_record_verified_html', {
      learner_id: 'learner',
      solution_hash: expect.any(String),
    });
    const allowedConfirm = await confirm.POST(request('/api/practice/confirm', confirmation));
    expect(allowedConfirm.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('react_mentor_confirm_verified_html_day', {
      learner_id: 'learner',
    });
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it('serves the React practice library without a membership check', async () => {
    const { GET } = await import('@/app/api/practice/react-library/route');
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const { html: document } = await response.json();
    expect(document).toContain('<script id="DATA"');
    expect(document).toContain("connect-src 'none'");
    expect(mocks.membership).not.toHaveBeenCalled();
  });

  it('loads the React practice library from the configured course release', async () => {
    const { GET } = await import('@/app/api/practice/react-library/route');
    const reactPractice = { sha256: 'a'.repeat(64), bytes: 42 };
    mocks.courseRelease.mockResolvedValue({ reactPractice });
    mocks.downloadObject.mockResolvedValue(Buffer.from('<!doctype html><head></head>'));

    const response = await GET();
    expect(response.status).toBe(200);
    expect((await response.json()).html).toContain('Content-Security-Policy');
    expect(mocks.downloadObject).toHaveBeenCalledWith(reactPractice);
    expect(mocks.membership).not.toHaveBeenCalled();
  });
});
