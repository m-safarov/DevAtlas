// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import html from '@/content/courses/html.json';
import { courseContentSchema } from '@/lib/courses/schema';
import { courseIndex } from '@/lib/courses/delivery';

const mocks = vi.hoisted(() => ({ client: vi.fn(), session: vi.fn(), fetch: vi.fn() }));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: mocks.client }));
vi.mock('@/lib/supabase/session', () => ({ getSessionWithTimeout: mocks.session }));
import { fetchCourseDay, fetchCourseIndex } from '@/lib/courses/fetch-course';
const canonical = courseContentSchema.parse(html);
const selected = { day: 1, lesson: canonical.lessons[0] };
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', mocks.fetch);
  mocks.client.mockReturnValue({});
  mocks.session.mockResolvedValue({ data: { session: { user: { id: 'account-a' }, access_token: 'verified-a' } } });
});
afterEach(() => vi.unstubAllGlobals());

it('loads the public Starter index without looking up a private session', async () => {
  const index = courseIndex(canonical);
  mocks.fetch.mockResolvedValue(Response.json(index));
  expect(await fetchCourseIndex('html', 'starter', new AbortController().signal)).toEqual({ index });
  expect(mocks.session).not.toHaveBeenCalled();
  expect(mocks.fetch).toHaveBeenCalledWith('/api/courses/html?view=index', expect.objectContaining({ headers: {}, cache: 'no-store' }));
});

it('loads the requested Starter practice without looking up or sending an account token', async () => {
  mocks.fetch.mockResolvedValue(Response.json(selected));
  const result = await fetchCourseDay('html', 'starter', new AbortController().signal, 1, { includePractice: true, expectedUserId: 'account-a' });
  expect(result).toEqual({ selected });
  expect(mocks.session).not.toHaveBeenCalled();
  expect(mocks.fetch).toHaveBeenCalledWith('/api/courses/html?day=1&practice=1', expect.objectContaining({ headers: {}, cache: 'no-store' }));
});

it('sends the expected account token for a protected course practice request', async () => {
  mocks.fetch.mockResolvedValue(Response.json(selected));
  const result = await fetchCourseDay('html', 'pro', new AbortController().signal, 1, { includePractice: true, expectedUserId: 'account-a' });
  expect(result).toEqual({ selected });
  expect(mocks.fetch).toHaveBeenCalledWith('/api/courses/html?day=1&practice=1', expect.objectContaining({ headers: { Authorization: 'Bearer verified-a' }, cache: 'no-store' }));
});

it.each(['account-b', null])('does not send an old session token when the requested owner is %s', async expectedUserId => {
  const result = await fetchCourseDay('html', 'pro', new AbortController().signal, 1, { includePractice: true, expectedUserId });
  expect(result).toEqual({ status: 401 });
  expect(mocks.fetch).not.toHaveBeenCalled();
});

it('does not start the protected fetch if the account-owned request was cancelled during session lookup', async () => {
  const controller = new AbortController();
  mocks.session.mockImplementation(async () => {
    controller.abort(new Error('account changed'));
    return { data: { session: { user: { id: 'account-a' }, access_token: 'verified-a' } } };
  });
  await expect(fetchCourseDay('html', 'pro', controller.signal, 1, { includePractice: true, expectedUserId: 'account-a' })).rejects.toThrow('account changed');
  expect(mocks.fetch).not.toHaveBeenCalled();
});
