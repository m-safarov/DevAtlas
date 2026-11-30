// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { POST as submitArenaRound } from '@/app/api/arena/leaderboard/route';
import { selectArenaQuestions } from '@/lib/arena/arena-engine';

let db: PGlite;
const now = Date.UTC(2026, 10, 30, 12, 0, 0);

vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: async () => null }));
vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
    },
    rpc: async (_name: string, args: Record<string, string | number | null>) => {
      const { rows } = await db.query<{ allowed: boolean }>(
        'select public.devatlas_allow_submission($1,$2,$3,$4) as allowed',
        [args.p_action, args.p_bucket, args.p_client_limit, args.p_global_limit],
      );
      return { data: rows[0].allowed, error: null };
    },
    from: () => ({
      insert: async (row: Record<string, string | number | null>) => {
        try {
          await db.query(
            `insert into public.devatlas_arena_scores
             (user_id, round_id, display_name, track, score, correct_count)
             values ($1,$2,$3,$4,$5,$6)`,
            [row.user_id, row.round_id, row.display_name, row.track, row.score, row.correct_count],
          );
          return { error: null };
        } catch (error) {
          return { error };
        }
      },
    }),
  }),
}));

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);
  for (const name of [
    '20261126165016_growth_integrations.sql',
    '20261130183536_public_submissions.sql',
  ]) {
    await db.exec(
      await readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8'),
    );
  }
}, 30_000);

beforeEach(async () => {
  await db.exec(`
    reset role;
    truncate table public.devatlas_arena_scores, public.devatlas_submission_limits;
    set role service_role;
  `);
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'unit-test-arena-key');
  vi.stubEnv('VERCEL', '');
  vi.spyOn(Date, 'now').mockReturnValue(now);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(async () => db?.close());

function arena(body: object, headers: Record<string, string> = {}) {
  return submitArenaRound(
    new Request('https://devatlas.test/api/arena/leaderboard', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
  );
}

async function start() {
  const response = await arena({ action: 'start', track: 'frontend' });
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  const { token } = (await response.json()) as { token: string };
  return token;
}

function finish(token: string) {
  return {
    action: 'finish',
    track: 'frontend',
    displayName: 'Test Learner',
    token,
    answers: selectArenaQuestions('frontend').map((question) => question.correctIndex),
  };
}

it('persists the server-calculated round score and acknowledges replay without inserting again', async () => {
  const round = finish(await start());
  vi.mocked(Date.now).mockReturnValue(now + 30_000);
  const response = await arena({ ...round, score: 123 });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, persisted: true, score: 995 });
  expect(await arena(round)).toMatchObject({ status: 200 });

  const { rows } = await db.query(
    'select display_name, track, score, correct_count from public.devatlas_arena_scores',
  );
  expect(rows).toEqual([
    {
      display_name: 'Test Learner',
      track: 'frontend',
      score: 995,
      correct_count: 6,
    },
  ]);
});

it('rejects a mismatched or expired round and respects the cross-site request gate', async () => {
  const round = finish(await start());
  const wrongTrack = await arena({ ...round, track: 'backend' });
  expect(wrongTrack.status).toBe(400);
  expect(await wrongTrack.json()).toEqual({ error: 'invalid_round' });
  const wrongOrigin = await arena(round, { 'sec-fetch-site': 'cross-site' });
  expect(wrongOrigin.status).toBe(403);
  expect(await wrongOrigin.json()).toEqual({ error: 'invalid_origin' });

  vi.mocked(Date.now).mockReturnValue(now + 120_001);
  const expired = await arena(round);
  expect(expired.status).toBe(400);
  expect(await expired.json()).toEqual({ error: 'invalid_round' });
  expect((await db.query('select id from public.devatlas_arena_scores')).rows).toEqual([]);
});

it('returns 429 for a round after the shared quota fills and does not save a score', async () => {
  const round = finish(await start());
  await db.exec(`
    insert into public.devatlas_submission_limits (action, bucket, minute, hits)
    values ('arena', -1, date_trunc('minute', statement_timestamp()), 240)
  `);
  const limited = await arena(round);
  expect(limited.status).toBe(429);
  expect(limited.headers.get('retry-after')).toBe('60');
  expect(await limited.json()).toEqual({ error: 'rate_limited' });
  expect((await db.query('select id from public.devatlas_arena_scores')).rows).toEqual([]);
});

it('does not fall back to a guest score when a provided session is invalid', async () => {
  const response = await arena(finish(await start()), { authorization: 'Bearer test-session' });
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: 'invalid_session' });
  expect((await db.query('select id from public.devatlas_arena_scores')).rows).toEqual([]);
});

it('limits client buckets and the total independently for each submission action', async () => {
  const { rows } = await db.query<{ actual: boolean[] }>(`
    select array[
      public.devatlas_allow_submission('program', 16, 2, 3),
      public.devatlas_allow_submission('program', 16, 2, 3),
      public.devatlas_allow_submission('program', 16, 2, 3),
      public.devatlas_allow_submission('program', 17, 2, 3),
      public.devatlas_allow_submission('program', null, 2, 3),
      public.devatlas_allow_submission('referral', 16, 2, 3),
      public.devatlas_allow_submission('program', 5000, 2, 3)
    ] as actual
  `);
  expect(rows[0].actual).toEqual([true, true, false, true, false, true, false]);
});

it('reserves raw Arena rows and the submission limits RPC for the service role', async () => {
  const { rows } = await db.query(`
    select r.role,
      has_table_privilege(r.role, 'public.devatlas_arena_scores', 'SELECT') as score_read,
      has_table_privilege(r.role, 'public.devatlas_arena_scores', 'INSERT') as score_insert,
      has_table_privilege(r.role, 'public.devatlas_submission_limits', 'SELECT') as limits_read,
      has_function_privilege(
        r.role, 'public.devatlas_allow_submission(text,integer,integer,integer)', 'EXECUTE'
      ) as limits_execute
    from unnest(array['anon','authenticated','service_role']) as r(role)
  `);
  expect(rows).toEqual([
    {
      role: 'anon',
      score_read: false,
      score_insert: false,
      limits_read: false,
      limits_execute: false,
    },
    {
      role: 'authenticated',
      score_read: false,
      score_insert: false,
      limits_read: false,
      limits_execute: false,
    },
    {
      role: 'service_role',
      score_read: true,
      score_insert: true,
      limits_read: true,
      limits_execute: true,
    },
  ]);
});
