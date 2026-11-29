// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
const mocks = vi.hoisted(() => ({
  authenticatedUser: vi.fn(),
  serverClient: vi.fn(),
  load: vi.fn(),
  courseAnswer: vi.fn(),
  projectAnswer: vi.fn(),
  readFile: vi.fn(),
  courseRelease: vi.fn(),
  downloadObject: vi.fn(),
  usePaidFixtures: true,
}));
vi.mock('@/lib/courses/access', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/courses/access')>();
  return {
    ...actual,
    courseAccessTier: (id: string) => {
      if (mocks.usePaidFixtures) {
        if (id === 'javascript-pro') return 'pro';
        if (id === 'architecture-expert') return 'expert';
      }
      return actual.courseAccessTier(id);
    },
  };
});
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: mocks.authenticatedUser }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.serverClient }));
vi.mock('@/lib/courses/content', () => ({ loadCourseContent: mocks.load }));
vi.mock('@/lib/courses/tutor', () => ({ courseAnswer: mocks.courseAnswer }));
vi.mock('@/lib/tutor/project-answers', () => ({ projectAnswer: mocks.projectAnswer }));
vi.mock('node:fs/promises', () => ({ readFile: mocks.readFile }));
vi.mock('@/lib/courses/course-storage', () => ({
  getCourseRelease: mocks.courseRelease,
  downloadCourseObject: mocks.downloadObject,
}));

import { POST as tutor } from '@/app/api/tutor/route';
import { GET as attachment } from '@/app/course-files/[filename]/route';

const bytes = Buffer.from('PAID_ATTACHMENT_SECRET');
const hash = createHash('sha256').update(bytes).digest('hex');
const filename = hash + '.txt';
const file = {
  url: '/course-files/' + filename,
  title: 'private notes.txt',
  bytes: bytes.length,
  sha256: hash,
};
function db(tier: 'pro' | 'expert' | 'starter') {
  const maybeSingle = vi.fn().mockResolvedValue({
    data: tier === 'starter' ? null : { tier, expires_at: '2099-01-01' },
    error: null,
  });
  mocks.serverClient.mockReturnValue({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  });
}
function ask(courseId: string, token?: string) {
  return tutor(
    new NextRequest('https://example.test/api/tutor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify({
        action: 'ask',
        courseId,
        questionId: 'premium-q1',
        userText: 'explain private lesson',
        isDeep: true,
        language: 'en',
      }),
    }),
  );
}
function download(token?: string) {
  return attachment(
    new Request('https://example.test/course-files/' + filename, {
      headers: token ? { authorization: 'Bearer ' + token } : {},
    }),
    { params: Promise.resolve({ filename }) },
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.usePaidFixtures = true;
  mocks.authenticatedUser.mockResolvedValue({ id: 'verified-user' });
  mocks.courseAnswer.mockResolvedValue({
    reply: 'PAID_SECTION_SECRET',
    source: { title: 'private', questionId: 'premium-q1' },
  });
  mocks.projectAnswer.mockReturnValue({
    reply: 'FREE_REACT_REFERENCE',
    source: { questionId: 'premium-q1' },
  });
  mocks.load.mockImplementation(async (id: string) => ({
    files: id === 'javascript-pro' ? [file] : [],
  }));
  mocks.readFile.mockResolvedValue(bytes);
  mocks.courseRelease.mockResolvedValue(null);
});
describe('tutor reference access', () => {
  it('denies unauthenticated premium questions before looking up or returning private sections', async () => {
    const response = await ask('javascript-pro');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'authentication_required' });
    expect(mocks.courseAnswer).not.toHaveBeenCalled();
    expect(mocks.load).not.toHaveBeenCalled();
  });
  it('denies insufficient membership and protects Expert answers from Pro members', async () => {
    db('starter');
    const forbidden = await ask('javascript-pro', 'verified');
    expect(forbidden.status).toBe(403);
    expect(await forbidden.text()).not.toContain('PAID_SECTION_SECRET');
    db('pro');
    const expert = await ask('architecture-expert', 'verified');
    expect(expert.status).toBe(403);
    expect(mocks.courseAnswer).not.toHaveBeenCalled();
  });
  it('allows paid references only after membership verification and sets no-store', async () => {
    db('expert');
    const response = await ask('javascript-pro', 'verified');
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('PAID_SECTION_SECRET');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('returns a retriable response if the authorized course reference is unavailable', async () => {
    db('pro');
    mocks.courseAnswer.mockRejectedValueOnce(new Error('private upstream failure'));
    const response = await ask('javascript-pro', 'verified');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'course_unavailable' });
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });
  it('does not return a different source when the requested reference is missing', async () => {
    db('expert');
    mocks.courseAnswer.mockResolvedValueOnce({
      reply: 'PAID_SECTION_SECRET',
      source: { questionId: 'different-question' },
    });
    const response = await ask('javascript-pro', 'verified');
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('PAID_SECTION_SECRET');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });
  it('preserves public React and ordinary-course local references with no auth dependency', async () => {
    const react = await ask('react');
    expect(react.status).toBe(200);
    expect(await react.text()).toContain('FREE_REACT_REFERENCE');
    expect(mocks.projectAnswer).toHaveBeenCalled();
    mocks.courseAnswer.mockResolvedValueOnce({
      reply: 'FREE_COURSE_REFERENCE',
      source: { questionId: 'premium-q1' },
    });
    const html = await ask('html');
    expect(html.status).toBe(200);
    expect(await html.text()).toContain('FREE_COURSE_REFERENCE');
    expect(mocks.courseAnswer).toHaveBeenCalledWith('html', expect.any(String), expect.any(Object));
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
  });

  it('provides local references for both former paid levels to guests', async () => {
    mocks.usePaidFixtures = false;
    for (const id of ['javascript-pro', 'architecture-expert']) {
      const response = await ask(id);
      expect(response.status, id).toBe(200);
      expect(await response.text()).toContain('PAID_SECTION_SECRET');
    }
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
  });
});
describe('course attachment access', () => {
  it('reads a private remote file only after the same membership check', async () => {
    const object = { sha256: hash, bytes: bytes.length, owners: [{ courseId: 'javascript-pro', title: file.title }] };
    mocks.courseRelease.mockResolvedValue({ files: { [filename]: object } });
    mocks.downloadObject.mockResolvedValue(bytes);
    expect((await download()).status).toBe(401);
    expect(mocks.downloadObject).not.toHaveBeenCalled();

    db('pro');
    const response = await download('verified');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('PAID_ATTACHMENT_SECRET');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(mocks.downloadObject).toHaveBeenCalledWith(object);
    expect(mocks.load).not.toHaveBeenCalled();
    expect(mocks.readFile).not.toHaveBeenCalled();
  });

  it('reports a broken release without falling back to disk', async () => {
    mocks.courseRelease.mockRejectedValue(new Error('private upstream failure'));
    const response = await download();
    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(mocks.load).not.toHaveBeenCalled();
  });

  it('denies anonymous and Starter access before reading bytes', async () => {
    const anonymous = await download();
    expect(anonymous.status).toBe(401);
    expect(await anonymous.text()).not.toContain('PAID_ATTACHMENT_SECRET');
    db('starter');
    const starter = await download('verified');
    expect(starter.status).toBe(403);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });
  it('permits verified Pro access and prevents shared caching', async () => {
    db('pro');
    const response = await download('verified');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('PAID_ATTACHMENT_SECRET');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });
  it('fails closed on unavailable membership storage without touching file bytes', async () => {
    mocks.serverClient.mockReturnValue(null);
    expect((await download('verified')).status).toBe(503);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });
  it('keeps a hash public when the same file is part of a free course', async () => {
    mocks.load.mockImplementation(async (id: string) => ({
      files: ['javascript-pro', 'html'].includes(id) ? [file] : [],
    }));
    const response = await download();
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('PAID_ATTACHMENT_SECRET');
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
    expect(response.headers.get('cache-control')).toBe('public, max-age=60');
  });
  it('lets guests download attachments belonging to an Advanced course', async () => {
    mocks.usePaidFixtures = false;
    const response = await download();
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('PAID_ATTACHMENT_SECRET');
    expect(mocks.authenticatedUser).not.toHaveBeenCalled();
    expect(response.headers.get('cache-control')).toBe('public, max-age=60');
  });
  it('uses Pro requirement for a file shared by Expert and Pro courses', async () => {
    mocks.load.mockImplementation(async (id: string) => ({
      files: ['architecture-expert', 'javascript-pro'].includes(id) ? [file] : [],
    }));
    db('pro');
    expect((await download('verified')).status).toBe(200);
  });
  it('does not let Pro users download Expert-only files', async () => {
    mocks.load.mockImplementation(async (id: string) => ({
      files: id === 'architecture-expert' ? [file] : [],
    }));
    db('pro');
    const response = await download('verified');
    expect(response.status).toBe(403);
    expect(mocks.readFile).not.toHaveBeenCalled();
  });
  it('rejects traversal/unknown filenames and still checks artifact integrity', async () => {
    expect(
      (
        await attachment(new Request('https://example.test/file'), {
          params: Promise.resolve({ filename: '../private.txt' }),
        })
      ).status,
    ).toBe(404);
    expect(mocks.load).not.toHaveBeenCalled();
    db('pro');
    mocks.readFile.mockResolvedValue(Buffer.from('CORRUPT'));
    expect((await download('verified')).status).toBe(404);
  });
});
