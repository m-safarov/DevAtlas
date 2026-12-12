// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { toBase64Url } from '@/lib/base64-url';
import { getPublicSupabaseConfig } from '@/lib/supabase/config';
import { isPublicSupabaseKey, isSecretSupabaseKey, supabaseOrigin } from '@/lib/supabase/credentials';
import { supabaseAdminKey, supabaseSigningKey } from '@/lib/supabase/secret';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const origin = 'https://supabase.example.test';
const publicKey = 'sb_publishable_fixture';
const serverKey = 'sb_secret_fixture';
const token = (role: string) => ['fixture', toBase64Url(JSON.stringify({ role })), 'signature'].join('.');

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', origin);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('SUPABASE_SECRET_KEY', '');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  'http://example.test',
  'https://name:password@example.test',
  'https://example.test?api=123',
  'https://example.test#fragment',
  'https://example.test/rest/v1',
  'https://a b.test',
])('rejects an unsafe URL before creating any client (%s)', async (url) => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', publicKey);
  vi.stubEnv('SUPABASE_SECRET_KEY', serverKey);
  expect(getPublicSupabaseConfig()).toBeNull();
  expect(getSupabaseServerClient()).toBeNull();
  const { getSupabaseAdminClient } = await import('@/lib/supabase/admin');
  expect(getSupabaseAdminClient()).toBeNull();
});

it.each(['http://127.0.0.1:54321', 'http://localhost:54321', 'http://[::1]:54321', origin])(
  'normalizes Supabase and loopback origins (%s)',
  (url) => expect(supabaseOrigin('  ' + url + '/ ')).toBe(url),
);

it('keeps public and private keys separate, including legacy JWT roles', async () => {
  for (const key of [publicKey, token('anon')]) {
    expect(isPublicSupabaseKey(key)).toBe(true);
    expect(isSecretSupabaseKey(key)).toBe(false);
  }
  for (const key of [serverKey, token('service_role')]) {
    expect(isSecretSupabaseKey(key)).toBe(true);
    expect(isPublicSupabaseKey(key)).toBe(false);
  }
  for (const key of [token('authenticated'), 'broken.invalid.payload', 'sb_unknown_fixture']) {
    expect(isSecretSupabaseKey(key)).toBe(false);
    expect(isPublicSupabaseKey(key)).toBe(false);
  }
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', serverKey);
  vi.stubEnv('SUPABASE_SECRET_KEY', token('anon'));
  expect(getPublicSupabaseConfig()).toBeNull();
  expect(getSupabaseServerClient()).toBeNull();
  const { getSupabaseAdminClient } = await import('@/lib/supabase/admin');
  expect(getSupabaseAdminClient()).toBeNull();
});

it('uses new keys for requests and preserves legacy signing while both are configured', () => {
  const anon = token('anon');
  const service = token('service_role');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', anon);
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', service);
  expect(getPublicSupabaseConfig()).toEqual({ url: origin, key: anon });
  expect(supabaseAdminKey()).toBe(service);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', publicKey);
  vi.stubEnv('SUPABASE_SECRET_KEY', serverKey);
  expect(getPublicSupabaseConfig()).toEqual({ url: origin, key: publicKey });
  expect(supabaseAdminKey()).toBe(serverKey);
  expect(supabaseSigningKey()).toBe(service);
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  expect(supabaseSigningKey()).toBe(serverKey);
});

it('routes server and admin SDK calls to the configured endpoint with separate keys', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', publicKey);
  vi.stubEnv('SUPABASE_SECRET_KEY', serverKey);
  const seen: string[] = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    expect(new URL(request.url).origin).toBe(origin);
    expect(request.redirect).toBe('error');
    expect(request.cache).toBe('no-store');
    seen.push(request.headers.get('apikey') ?? '');
    return Response.json([]);
  });
  const { getSupabaseAdminClient } = await import('@/lib/supabase/admin');
  const userResult = await getSupabaseServerClient('Bearer fixture')!.from('example').select('id');
  const adminResult = await getSupabaseAdminClient()!.from('example').select('id');
  expect(userResult.error).toBeNull();
  expect(adminResult.error).toBeNull();
  expect(seen).toEqual([publicKey, serverKey]);
});
