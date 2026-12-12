// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyEvent, createPlanDb } from './billing-db';
import { attachPlanApi, REVISION } from './fake-plan-api';
import { fakeAdmin, type FakeUser } from './fake-supabase-admin';

const mocks = vi.hoisted(() => ({ server: vi.fn(), admin: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ getSupabaseServerClient: mocks.server }));
vi.mock('@/lib/supabase/admin', () => ({ getSupabaseAdminClient: mocks.admin }));

import { requireAdmin } from '@/lib/account/require-admin';
import {
  POST as openAdminPage,
  DELETE as clearAdminPage,
} from '@/app/api/admin/page-session/route';
import { proxy } from '@/proxy';
import { NextRequest } from 'next/server';
import { authenticatedUser } from '@/lib/account/require-user';
import { DELETE as deleteUser, GET as listUsers } from '@/app/api/admin/users/route';
import { GET as getUser } from '@/app/api/admin/users/[userId]/route';
import { POST as changeMembership } from '@/app/api/admin/memberships/route';
import { POST as resetModeration } from '@/app/api/admin/moderation/route';
import { POST as changeRole } from '@/app/api/admin/roles/route';
import { POST as changeBan } from '@/app/api/admin/bans/route';
import { POST as sendNotification } from '@/app/api/admin/notifications/route';
import { GET as readCommunityReports } from '@/app/api/admin/community-reports/route';
import { GET as readAudit } from '@/app/api/admin/audit/route';
import { GET as integrationStatus } from '@/app/api/admin/integrations/route';

const OWNER_ID = '00000000-0000-4000-8000-000000000001';
const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ID = '33333333-3333-4333-8333-333333333333';
const DAY = 86_400_000;

const owner: FakeUser = {
  id: OWNER_ID,
  email: 'owner@example.test',
  app_metadata: { provider: 'email', providers: ['email'], app_role: 'admin', app_owner: true },
};
const helper: FakeUser = {
  id: ADMIN_ID,
  email: 'helper@example.test',
  app_metadata: { provider: 'google', providers: ['google'], app_role: 'admin' },
};
const learner: FakeUser = { id: TARGET_ID, email: 'learner@example.test' };
const other: FakeUser = { id: OTHER_ID, email: 'other@example.test' };

function request(
  body?: unknown,
  options: { token?: string | null; method?: string; url?: string } = {},
) {
  const token = options.token === undefined ? 'token' : options.token;
  return new Request(options.url ?? 'https://example.test/api/admin', {
    method: options.method ?? (body === undefined ? 'GET' : 'POST'),
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
}

/** The signed-in caller as seen by `auth.getUser` on the anon server client. */
function signIn(
  user: FakeUser | null,
  options: { level?: string; confirmed?: boolean; anonymous?: boolean; banned?: boolean } = {},
) {
  const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
  const client = {
    rpc,
    auth: {
      getUser: vi.fn().mockResolvedValue(
        user
          ? {
              data: {
                user: {
                  ...user,
                  is_anonymous: options.anonymous ?? false,
                  email_confirmed_at: options.confirmed === false ? null : '2026-01-01',
                  banned_until: options.banned ? new Date(Date.now() + DAY).toISOString() : null,
                },
              },
              error: null,
            }
          : { data: { user: null }, error: { message: 'bad' } },
      ),
      mfa: {
        getAuthenticatorAssuranceLevel: vi
          .fn()
          .mockResolvedValue({ data: { currentLevel: options.level ?? 'aal2' }, error: null }),
      },
    },
  };
  mocks.server.mockReturnValue(client);
  return client;
}

function backend(users: FakeUser[] = [owner, helper, learner, other], tables = {}) {
  const fake = fakeAdmin(users, tables);
  mocks.admin.mockReturnValue(fake.client);
  return fake;
}

let db: Awaited<ReturnType<typeof createPlanDb>>;
beforeAll(async () => {
  db = await createPlanDb();
}, 30_000);
afterAll(async () => db?.close());

const planBackend = (seed?: Parameters<typeof attachPlanApi>[2]) =>
  attachPlanApi(db, backend(), seed);

function planRequest(
  fields: object,
  expectedRevision: string | null = null,
  requestId: string = crypto.randomUUID(),
) {
  const req = request({ ...fields, expectedRevision });
  req.headers.set('Idempotency-Key', requestId);
  return req;
}

const body = async (response: Response) => response.json();

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('requireAdmin', () => {
  it('rejects a missing or invalid token', async () => {
    expect(await requireAdmin(request(undefined, { token: null }))).toMatchObject({
      ok: false,
      status: 401,
    });
    signIn(null);
    expect(await requireAdmin(request())).toMatchObject({ ok: false, status: 401 });
  });

  it('rejects ordinary users and unconfirmed or anonymous accounts', async () => {
    for (const [user, options] of [
      [learner, {}],
      [{ ...learner, app_metadata: { app_role: 'user' } }, {}],
      [helper, { confirmed: false }],
      [helper, { anonymous: true }],
    ] as const) {
      signIn(user, options);
      expect(await requireAdmin(request())).toMatchObject({
        ok: false,
        status: 403,
        error: 'admin_required',
      });
    }
  });

  it('requires the aal2 level even for an admin', async () => {
    signIn(helper, { level: 'aal1' });
    expect(await requireAdmin(request())).toMatchObject({ status: 403, error: 'mfa_required' });
  });

  it('refuses a banned admin whose access token is still valid', async () => {
    signIn(helper, { banned: true });
    expect(await requireAdmin(request())).toMatchObject({ status: 403, error: 'account_banned' });
  });

  it('accepts an admin whose session passed the second factor', async () => {
    signIn(helper);
    expect(await requireAdmin(request())).toMatchObject({ ok: true });
  });

  it('recognizes the server owner flag independently of the admin role, with MFA', async () => {
    const siteOwner = { ...owner, app_metadata: { app_owner: true } };
    signIn(siteOwner, { level: 'aal1' });
    expect(await requireAdmin(request())).toMatchObject({ error: 'mfa_required' });
    signIn(siteOwner);
    backend([siteOwner, learner]);
    const response = await listUsers(
      request(undefined, { url: 'https://example.test/api/admin/users?filter=admins' }),
    );
    expect(await body(response)).toMatchObject({
      viewer: { id: OWNER_ID, isOwner: true },
      users: [{ id: OWNER_ID, isAdmin: true, isOwner: true }],
    });
    expect((await changeRole(request({ action: 'grant', userId: TARGET_ID }))).status).toBe(200);
  });

  it('rejects client metadata and string flags, even with an MFA session', async () => {
    const forged = {
      ...learner,
      app_metadata: { app_owner: 'true' },
      user_metadata: { app_owner: true, app_role: 'admin' },
    };
    const client = signIn(forged);
    expect(await requireAdmin(request())).toMatchObject({ error: 'admin_required' });
    expect(client.auth.mfa.getAuthenticatorAssuranceLevel).not.toHaveBeenCalled();
  });
});

describe('authenticatedUser', () => {
  it('refuses a banned learner before any database call', async () => {
    const client = signIn(learner, { banned: true });
    expect(await authenticatedUser(request())).toBeNull();
    expect(client.rpc).not.toHaveBeenCalled();
    signIn(learner);
    expect(await authenticatedUser(request())).toMatchObject({ id: TARGET_ID });
  });
});

describe('every admin route checks the caller before touching data', () => {
  const calls: [string, () => Promise<Response>][] = [
    ['list users', () => listUsers(request())],
    ['user detail', () => getUser(request(), { params: Promise.resolve({ userId: TARGET_ID }) })],
    [
      'delete user',
      () => deleteUser(request({ userId: TARGET_ID, confirmEmail: 'a@b.c' }, { method: 'DELETE' })),
    ],
    ['membership', () => changeMembership(planRequest({ action: 'revoke', userId: TARGET_ID }))],
    ['role', () => changeRole(request({ action: 'grant', userId: TARGET_ID }))],
    ['ban', () => changeBan(request({ action: 'ban', userId: TARGET_ID, days: 1 }))],
    ['moderation', () => resetModeration(request({ action: 'reset', userId: TARGET_ID }))],
    ['notify', () => sendNotification(request({ userId: TARGET_ID, message: 'hi' }))],
    ['audit', () => readAudit(request())],
  ];

  it.each(calls)(
    '%s: 401 for a bad token, 403 for a learner, a banned admin or without aal2',
    async (_, call) => {
      signIn(null);
      expect((await call()).status).toBe(401);
      signIn(learner);
      expect((await call()).status).toBe(403);
      signIn(helper, { level: 'aal1' });
      const noMfa = await call();
      expect(noMfa.status).toBe(403);
      expect(await body(noMfa)).toEqual({ error: 'mfa_required' });
      signIn(helper, { banned: true });
      expect((await call()).status).toBe(403);
      expect(mocks.admin).not.toHaveBeenCalled();
    },
  );
});

describe('request validation', () => {
  it('rejects malformed or oversized bodies before any data access', async () => {
    signIn(helper);
    const cases: [(r: Request) => Promise<Response>, unknown][] = [
      [changeMembership, { action: 'grant', userId: 'not-a-uuid', tier: 'pro', days: 30 }],
      [changeMembership, { action: 'grant', userId: TARGET_ID, tier: 'admin', days: 30 }],
      [changeMembership, { action: 'grant', userId: TARGET_ID, tier: 'pro', days: 0 }],
      [changeMembership, { action: 'grant', userId: TARGET_ID, tier: 'pro', days: 99999 }],
      [changeMembership, { action: 'delete-user', userId: TARGET_ID }],
      [changeRole, { action: 'promote', userId: TARGET_ID }],
      [changeRole, { userId: TARGET_ID }],
      [changeBan, { action: 'ban', userId: TARGET_ID, days: 0 }],
      [changeBan, { action: 'ban', userId: TARGET_ID, days: 1.5 }],
      [changeBan, { action: 'ban', userId: TARGET_ID }],
      [sendNotification, { userId: TARGET_ID, message: '' }],
      [sendNotification, { userId: TARGET_ID, message: '   \n  ' }],
      [sendNotification, { userId: TARGET_ID, message: 'x'.repeat(501) }],
      [sendNotification, { userId: 'nope', message: 'hi' }],
      [sendNotification, { userId: TARGET_ID, message: 42 }],
      [changeRole, '{not json'],
    ];
    for (const [route, payload] of cases) {
      const response = await route(
        route === changeMembership ? planRequest(payload as object) : request(payload),
      );
      expect(response.status).toBe(400);
    }
    const huge = await sendNotification(request({ userId: TARGET_ID, message: 'x'.repeat(5000) }));
    expect(huge.status).toBe(413);
    expect(mocks.admin).not.toHaveBeenCalled();
  });
});

describe('owner protection', () => {
  it('blocks every destructive action against the owner, even by another admin', async () => {
    signIn(helper);
    const fake = await planBackend({
      grant: { user_id: OWNER_ID, tier: 'expert', expires_at: '2099-01-01T00:00:00.000Z' },
    });
    const attempts = [
      changeRole(request({ action: 'revoke', userId: OWNER_ID })),
      changeBan(request({ action: 'ban', userId: OWNER_ID, days: null })),
      changeMembership(planRequest({ action: 'revoke', userId: OWNER_ID }, REVISION)),
      deleteUser(
        request({ userId: OWNER_ID, confirmEmail: 'owner@example.test' }, { method: 'DELETE' }),
      ),
    ];
    for (const response of await Promise.all(attempts)) {
      expect(response.status).toBe(403);
      expect(await body(response)).toEqual({ error: 'owner_protected' });
    }
    expect(fake.spies.updateUserById).not.toHaveBeenCalled();
    expect(fake.spies.deleteUser).not.toHaveBeenCalled();
    expect(fake.rpc).not.toHaveBeenCalled();
    expect(fake.data.react_mentor_plan_grants).toHaveLength(1);
    expect(fake.data.react_mentor_admin_audit).toHaveLength(0);
  });

  it('still lets an admin extend the owner membership', async () => {
    signIn(helper);
    const end = new Date(Date.now() + 5 * DAY).toISOString();
    await planBackend({
      grant: { user_id: OWNER_ID, tier: 'pro', expires_at: end },
    });
    const response = await changeMembership(
      planRequest({ action: 'extend', userId: OWNER_ID, days: 3 }, REVISION),
    );
    expect(response.status).toBe(200);
  });

  it('prevents a delegated admin replacing the owner plan with a shorter grant', async () => {
    const original = { user_id: OWNER_ID, tier: 'expert', expires_at: '2099-01-01T00:00:00Z' };
    const fake = await planBackend({ grant: original });
    const before = fake.data.react_mentor_plan_grants;
    const grant = { action: 'grant', userId: OWNER_ID, tier: 'pro', days: 1 };
    signIn(helper);
    const denied = await changeMembership(planRequest(grant, REVISION));
    expect(denied.status).toBe(403);
    expect(await body(denied)).toEqual({ error: 'owner_protected' });
    expect(fake.rpc).not.toHaveBeenCalled();
    expect(fake.data.react_mentor_plan_grants).toEqual(before);
    expect(fake.data.react_mentor_admin_audit).toHaveLength(0);
    signIn(owner);
    expect((await changeMembership(planRequest(grant, REVISION))).status).toBe(200);
    expect(fake.data.react_mentor_plan_grants[0]).toMatchObject({
      tier: 'pro',
      granted_by: OWNER_ID,
    });
  });

  it('does not let an admin take days off the owner membership', async () => {
    signIn(helper);
    const end = new Date(Date.now() + 5 * DAY).toISOString();
    const fake = await planBackend({
      grant: { user_id: OWNER_ID, tier: 'pro', expires_at: end },
    });
    const response = await changeMembership(
      planRequest({ action: 'shorten', userId: OWNER_ID, days: 3 }, REVISION),
    );
    expect(response.status).toBe(403);
    expect(fake.rpc).not.toHaveBeenCalled();
    expect(new Date(String(fake.data.react_mentor_plan_grants[0].expires_at)).toISOString()).toBe(
      end,
    );
  });
});

describe('taking days off a membership', () => {
  it('moves the end date back, keeps the tier and logs negative days', async () => {
    signIn(helper);
    const end = new Date(Date.now() + 20 * DAY).toISOString();
    const fake = await planBackend({
      grant: { user_id: TARGET_ID, tier: 'expert', expires_at: end },
    });
    const response = await changeMembership(
      planRequest({ action: 'shorten', userId: TARGET_ID, days: 5 }, REVISION),
    );
    expect(response.status).toBe(200);
    const saved = fake.data.react_mentor_plan_grants[0];
    expect(saved.tier).toBe('expert');
    expect(new Date(end).getTime() - new Date(String(saved.expires_at)).getTime()).toBe(5 * DAY);
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({
      action: 'membership_extend',
      details: expect.objectContaining({ days: -5 }),
    });
  });

  it('never goes below today: too many days end the plan now', async () => {
    signIn(helper);
    const end = new Date(Date.now() + 2 * DAY).toISOString();
    const fake = await planBackend({
      grant: { user_id: TARGET_ID, tier: 'pro', expires_at: end },
    });
    const before = Date.now();
    const response = await changeMembership(
      planRequest({ action: 'shorten', userId: TARGET_ID, days: 30 }, REVISION),
    );
    expect(response.status).toBe(200);
    const saved = new Date(String(fake.data.react_mentor_plan_grants[0].expires_at)).getTime();
    expect(saved).toBeGreaterThanOrEqual(before);
    expect(saved).toBeLessThanOrEqual(Date.now());
  });

  it('refuses an expired or missing plan and bad day counts', async () => {
    signIn(helper);
    await planBackend({
      grant: {
        user_id: TARGET_ID,
        tier: 'pro',
        expires_at: new Date(Date.now() - DAY).toISOString(),
      },
    });
    expect(
      (
        await changeMembership(
          planRequest({ action: 'shorten', userId: TARGET_ID, days: 1 }, REVISION),
        )
      ).status,
    ).toBe(409);
    for (const days of [0, -3, 4000, 1.5])
      expect(
        (
          await changeMembership(
            planRequest({ action: 'shorten', userId: TARGET_ID, days }, REVISION),
          )
        ).status,
      ).toBe(400);
    await planBackend();
    expect(
      (await changeMembership(planRequest({ action: 'shorten', userId: TARGET_ID, days: 1 })))
        .status,
    ).toBe(404);
  });
});

describe('admin role', () => {
  it('only the owner grants or removes the role', async () => {
    signIn(helper);
    const fake = backend();
    const response = await changeRole(request({ action: 'grant', userId: TARGET_ID }));
    expect(response.status).toBe(403);
    expect(await body(response)).toEqual({ error: 'owner_required' });
    expect(fake.spies.updateUserById).not.toHaveBeenCalled();
  });

  it('owner grants the role, keeps other metadata and gets the updated user back', async () => {
    signIn(owner);
    const fake = backend();
    const response = await changeRole(request({ action: 'grant', userId: TARGET_ID }));
    expect(response.status).toBe(200);
    expect((await body(response)).user).toMatchObject({
      id: TARGET_ID,
      isAdmin: true,
      isOwner: false,
    });
    expect(fake.accounts.get(TARGET_ID)?.app_metadata).toMatchObject({
      app_role: 'admin',
      providers: ['email'],
    });
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({
      action: 'role_grant',
      actor_id: OWNER_ID,
      target_id: TARGET_ID,
    });
  });

  it('owner removes the role from an admin but not from themself', async () => {
    signIn(owner);
    const fake = backend();
    const removed = await changeRole(request({ action: 'revoke', userId: ADMIN_ID }));
    expect(removed.status).toBe(200);
    expect((await body(removed)).user.isAdmin).toBe(false);
    expect(fake.accounts.get(ADMIN_ID)?.app_metadata).not.toHaveProperty('app_role');
    expect(fake.accounts.get(ADMIN_ID)?.app_metadata).toMatchObject({ providers: ['google'] });

    const self = await changeRole(request({ action: 'revoke', userId: OWNER_ID }));
    expect(self.status).toBe(403);
    expect(fake.accounts.get(OWNER_ID)?.app_metadata).toMatchObject({
      app_role: 'admin',
      app_owner: true,
    });
  });

  it('refuses to promote an unconfirmed or banned account', async () => {
    signIn(owner);
    backend([
      owner,
      { ...learner, email_confirmed_at: null },
      { ...other, banned_until: new Date(Date.now() + DAY).toISOString() },
    ]);
    expect((await changeRole(request({ action: 'grant', userId: TARGET_ID }))).status).toBe(400);
    expect((await changeRole(request({ action: 'grant', userId: OTHER_ID }))).status).toBe(409);
  });

  it('returns 404 for an unknown account', async () => {
    signIn(owner);
    backend([owner]);
    expect((await changeRole(request({ action: 'grant', userId: TARGET_ID }))).status).toBe(404);
  });
});

describe('ban and unban', () => {
  it('bans for a number of days through ban_duration and shows it in the row', async () => {
    signIn(helper);
    const fake = backend();
    const response = await changeBan(request({ action: 'ban', userId: TARGET_ID, days: 7 }));
    expect(response.status).toBe(200);
    expect(fake.spies.updateUserById).toHaveBeenCalledWith(TARGET_ID, { ban_duration: '168h' });
    const user = (await body(response)).user;
    expect(new Date(user.bannedUntil).getTime() - Date.now()).toBeGreaterThan(6.99 * DAY);
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({
      action: 'ban',
      details: { days: 7 },
    });
  });

  it('bans until lifted and unbans with "none"', async () => {
    signIn(helper);
    const fake = backend();
    await changeBan(request({ action: 'ban', userId: TARGET_ID, days: null }));
    expect(fake.spies.updateUserById).toHaveBeenLastCalledWith(TARGET_ID, {
      ban_duration: '876000h',
    });
    const lifted = await changeBan(request({ action: 'unban', userId: TARGET_ID }));
    expect(fake.spies.updateUserById).toHaveBeenLastCalledWith(TARGET_ID, { ban_duration: 'none' });
    expect((await body(lifted)).user.bannedUntil).toBeNull();
  });

  it('cannot ban yourself or another admin', async () => {
    signIn(helper);
    const fake = backend();
    const self = await changeBan(request({ action: 'ban', userId: ADMIN_ID, days: 1 }));
    expect(await body(self)).toEqual({ error: 'cannot_target_self' });
    signIn(owner);
    const admin = await changeBan(request({ action: 'ban', userId: ADMIN_ID, days: 1 }));
    expect(await body(admin)).toEqual({ error: 'admin_protected' });
    expect(fake.spies.updateUserById).not.toHaveBeenCalled();
  });
});

describe('notifications', () => {
  it('stores trimmed plain text from the server with the sender', async () => {
    signIn(helper);
    const fake = backend();
    const response = await sendNotification(
      request({ userId: TARGET_ID, message: '  Салом!\u0007 <b>Дарс</b>  ' }),
    );
    expect(response.status).toBe(200);
    expect(fake.data.react_mentor_notifications).toEqual([
      expect.objectContaining({
        user_id: TARGET_ID,
        body: 'Салом! <b>Дарс</b>',
        created_by: ADMIN_ID,
      }),
    ]);
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({
      action: 'notify',
      details: { length: 'Салом! <b>Дарс</b>'.length },
    });
  });

  it('accepts exactly 500 characters and refuses unknown accounts', async () => {
    signIn(helper);
    backend();
    expect(
      (await sendNotification(request({ userId: TARGET_ID, message: 'я'.repeat(500) }))).status,
    ).toBe(200);
    backend([helper]);
    expect((await sendNotification(request({ userId: TARGET_ID, message: 'hi' }))).status).toBe(
      404,
    );
  });

  it('reports a database failure instead of pretending success', async () => {
    signIn(helper);
    const fake = backend();
    fake.failing.add('react_mentor_notifications');
    expect((await sendNotification(request({ userId: TARGET_ID, message: 'hi' }))).status).toBe(
      503,
    );
  });
});

describe('memberships', () => {
  it('requires a valid revision and idempotency key before touching service data', async () => {
    signIn(helper);
    const fields = { action: 'grant', userId: TARGET_ID, tier: 'pro', days: 1 };
    for (const req of [
      request({ ...fields, expectedRevision: null }),
      planRequest(fields, null, 'invalid'),
      planRequest(fields, 'invalid'),
      planRequest({ ...fields, actor: OWNER_ID }),
      planRequest({ ...fields, action: 'revoke' }),
    ]) {
      expect((await changeMembership(req)).status).toBe(400);
    }
    const missing = request(fields);
    missing.headers.set('Idempotency-Key', crypto.randomUUID());
    expect((await changeMembership(missing)).status).toBe(400);
    expect(mocks.admin).not.toHaveBeenCalled();
  });

  it('applies one request once and rejects stale edits or reuse against another user', async () => {
    signIn(helper);
    const fake = await planBackend();
    const grant = { action: 'grant', userId: TARGET_ID, tier: 'expert', days: 30 };
    const id = crypto.randomUUID();
    for (let i = 0; i < 2; i += 1) {
      const response = await changeMembership(planRequest(grant, null, id));
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(await body(response)).toMatchObject({
        requestId: id,
        user: { id: TARGET_ID, grant: { tier: 'expert', revision: id, grantedById: ADMIN_ID } },
      });
    }
    const conflicts = [
      [planRequest(grant), 'stale_grant'],
      [planRequest(grant, id, id), 'request_conflict'],
      [planRequest({ ...grant, userId: OTHER_ID }, null, id), 'request_conflict'],
      [planRequest({ ...grant, days: 31 }, null, id), 'request_conflict'],
    ] as const;
    for (const [req, error] of conflicts) {
      const response = await changeMembership(req);
      expect(response.status).toBe(409);
      expect(await body(response)).toEqual({ error });
    }
    expect(fake.data.react_mentor_admin_audit).toMatchObject([{ id, actor_id: ADMIN_ID }]);
    expect(fake.data.react_mentor_plan_events).toMatchObject([
      {
        id,
        user_id: TARGET_ID,
        old_tier: 'starter',
        new_tier: 'expert',
        seen_at: null,
      },
    ]);
  });

  it('renews an expired manual grant from now and keeps the original granter', async () => {
    signIn(helper);
    const fake = await planBackend({
      grant: {
        user_id: TARGET_ID,
        tier: 'pro',
        granted_by: OWNER_ID,
        expires_at: '2001-01-01T00:00:00Z',
      },
    });
    const start = Date.now();
    const response = await changeMembership(
      planRequest({ action: 'extend', userId: TARGET_ID, days: 4 }, REVISION),
    );
    expect(response.status).toBe(200);
    const result = await body(response);
    expect(result.user.grant).toMatchObject({
      tier: 'pro',
      active: true,
      daysLeft: 4,
      grantedById: OWNER_ID,
      revision: result.requestId,
    });
    const end = Date.parse(result.user.grant.expiresAt);
    expect(end).toBeGreaterThanOrEqual(start + 4 * DAY);
    expect(end).toBeLessThanOrEqual(Date.now() + 4 * DAY);
    expect(fake.data.react_mentor_plan_events).toMatchObject([
      {
        id: result.requestId,
        old_tier: 'starter',
        new_tier: 'pro',
      },
    ]);
  });

  it('rechecks the actor inside the transaction after role removal', async () => {
    signIn(helper);
    const fake = await planBackend();
    await db.query("update auth.users set raw_app_meta_data = '{}' where id = $1", [ADMIN_ID]);
    const response = await changeMembership(
      planRequest({ action: 'grant', userId: TARGET_ID, tier: 'expert', days: 1 }),
    );
    expect(response.status).toBe(403);
    expect(await body(response)).toEqual({ error: 'admin_required' });
    expect(fake.data.react_mentor_plan_grants).toHaveLength(0);
    expect(fake.data.react_mentor_admin_audit).toHaveLength(0);
    expect(fake.data.react_mentor_plan_events).toHaveLength(0);
  });

  it('distinguishes a committed grant followed by a reload failure from an unavailable RPC', async () => {
    signIn(helper);
    const fake = await planBackend();
    const grant = { action: 'grant', userId: TARGET_ID, tier: 'expert', days: 3 };
    const requestId = crypto.randomUUID();
    fake.rpc.mockRejectedValueOnce(new Error('private transport failure'));
    const failure = await changeMembership(planRequest(grant, null, requestId));
    expect(failure.status).toBe(503);
    expect(await body(failure)).toEqual({ error: 'unavailable' });
    fake.failing.add('react_mentor_effective_memberships');
    const success = await changeMembership(planRequest(grant, null, requestId));
    expect(success.status).toBe(200);
    expect(await body(success)).toEqual({ requestId, user: null });
    expect(fake.data.react_mentor_plan_events).toHaveLength(1);
  });

  it.each([
    ['dodo', 'active', 5],
    ['dodo', 'cancelled', 5],
    ['dodo', 'on_hold', -2],
    ['smartpay', 'paid', 30],
  ] as const)(
    'preserves provider-managed subscriptions (%s %s %d days)',
    async (provider, status, days) => {
      signIn(owner);
      const original = {
        user_id: TARGET_ID,
        tier: 'pro',
        source: 'payment',
        expires_at: new Date(Date.now() + days * DAY).toISOString(),
        provider,
        provider_subscription_id: 'test-subscription',
        provider_status: status,
      };
      const fake = await planBackend({ payment: original });
      const before = fake.data.react_mentor_memberships;
      let revision: string | null = null;
      for (const change of [
        { action: 'grant', tier: 'expert', days: 90 },
        { action: 'extend', days: 5 },
        { action: 'shorten', days: 5 },
        { action: 'revoke' },
      ]) {
        const response = await changeMembership(
          planRequest({ ...change, userId: TARGET_ID }, revision),
        );
        expect(response.status).toBe(200);
        const { user, requestId } = await body(response);
        expect(user.paid).toMatchObject({ source: 'payment', tier: 'pro', paymentManaged: true });
        if (change.action === 'revoke') {
          expect(user.grant).toBeNull();
          expect(user.membership).toEqual(user.paid);
        } else {
          expect(user.grant).toMatchObject({ tier: 'expert', revision: requestId });
          expect(user.membership).toMatchObject({ source: 'admin', tier: 'expert', active: true });
        }
        revision = requestId;
        expect(fake.data.react_mentor_memberships).toEqual(before);
      }
      expect(fake.data.react_mentor_plan_grants).toHaveLength(0);
      expect(fake.data.react_mentor_admin_audit).toHaveLength(4);
      expect(fake.data.react_mentor_plan_events).toHaveLength(4);
    },
  );

  it.each([true, false])(
    'does not overwrite a payment arriving during a grant (existing row: %s)',
    async (existing) => {
      signIn(helper);
      const previous = {
        user_id: TARGET_ID,
        tier: 'pro',
        source: 'admin',
        expires_at: '2025-01-01T00:00:00Z',
      };
      const fake = await planBackend({ grant: existing ? previous : undefined });
      const run = fake.rpc.getMockImplementation()!;
      fake.rpc.mockImplementationOnce(async (name, args) => {
        expect(await applyEvent(db, { user: TARGET_ID, id: crypto.randomUUID() })).toBe('applied');
        return run(name, args);
      });
      const response = await changeMembership(
        planRequest(
          { userId: TARGET_ID, action: 'grant', tier: 'expert', days: 90 },
          existing ? REVISION : null,
        ),
      );
      expect(response.status).toBe(200);
      expect((await body(response)).user).toMatchObject({
        grant: { tier: 'expert', source: 'admin' },
        paid: { tier: 'pro', source: 'payment', active: true },
      });
      expect(fake.data.react_mentor_memberships).toMatchObject([
        {
          user_id: TARGET_ID,
          source: 'payment',
          provider: 'dodo',
          provider_subscription_id: 'sub_1',
        },
      ]);
      expect(fake.data.react_mentor_admin_audit).toHaveLength(1);
    },
  );

  it('grants a plan and records who gave it', async () => {
    signIn(helper);
    const fake = await planBackend();
    const response = await changeMembership(
      planRequest({ action: 'grant', userId: TARGET_ID, tier: 'expert', days: 10 }),
    );
    expect(response.status).toBe(200);
    const saved = fake.data.react_mentor_plan_grants[0];
    expect(saved).toMatchObject({
      user_id: TARGET_ID,
      tier: 'expert',
      granted_by: ADMIN_ID,
    });
    const days = (new Date(String(saved.expires_at)).getTime() - Date.now()) / DAY;
    expect(days).toBeGreaterThan(9.99);
    expect(days).toBeLessThan(10.01);
    expect((await body(response)).user.membership).toMatchObject({
      tier: 'expert',
      active: true,
      daysLeft: 10,
      source: 'admin',
      grantedByEmail: 'helper@example.test',
    });
  });

  it('keeps stale Dodo provider columns on the paid row and out of the independent grant', async () => {
    signIn(helper);
    const fake = await planBackend({
      payment: {
        user_id: TARGET_ID,
        tier: 'pro',
        expires_at: new Date(Date.now() - DAY).toISOString(),
        source: 'payment',
        provider: 'dodo',
        provider_customer_id: 'cus_old',
        provider_subscription_id: 'sub_old',
        provider_status: 'cancelled',
        cancel_at_period_end: true,
        provider_event_at: '2026-11-01T00:00:00.000Z',
      },
    });
    const original = fake.data.react_mentor_memberships;
    const response = await changeMembership(
      planRequest({ action: 'grant', userId: TARGET_ID, tier: 'pro', days: 30 }),
    );
    expect(response.status).toBe(200);
    expect(fake.data.react_mentor_memberships).toEqual(original);
    const saved = fake.data.react_mentor_plan_grants[0];
    expect(saved).toMatchObject({
      user_id: TARGET_ID,
      tier: 'pro',
      granted_by: ADMIN_ID,
    });
    for (const field of [
      'provider',
      'provider_customer_id',
      'provider_subscription_id',
      'provider_status',
      'cancel_at_period_end',
      'provider_event_at',
    ]) {
      expect(saved).not.toHaveProperty(field);
    }
    expect((await body(response)).user).toMatchObject({
      membership: { source: 'admin', tier: 'pro', active: true },
      paid: { source: 'payment', active: false, paymentManaged: false },
    });
  });

  it('extends from the current end date and keeps tier and granter', async () => {
    signIn(helper);
    const end = new Date(Date.now() + 20 * DAY).toISOString();
    const fake = await planBackend({
      grant: {
        user_id: TARGET_ID,
        tier: 'expert',
        expires_at: end,
        source: 'admin',
        granted_by: OWNER_ID,
        granted_at: '2026-11-01T00:00:00.000Z',
      },
    });
    const response = await changeMembership(
      planRequest({ action: 'extend', userId: TARGET_ID, days: 5 }, REVISION),
    );
    expect(response.status).toBe(200);
    const saved = fake.data.react_mentor_plan_grants[0];
    expect(saved).toMatchObject({ tier: 'expert', granted_by: OWNER_ID });
    expect(new Date(String(saved.expires_at)).getTime() - new Date(end).getTime()).toBe(5 * DAY);
    expect((await body(response)).user.membership.grantedByEmail).toBe('owner@example.test');
  });

  it('refuses to extend or revoke when there is no membership', async () => {
    signIn(helper);
    const fake = await planBackend();
    expect(
      (await changeMembership(planRequest({ action: 'extend', userId: TARGET_ID, days: 5 })))
        .status,
    ).toBe(404);
    expect(
      (await changeMembership(planRequest({ action: 'revoke', userId: TARGET_ID }))).status,
    ).toBe(404);
    expect(fake.data.react_mentor_memberships).toHaveLength(0);
    expect(fake.data.react_mentor_plan_grants).toHaveLength(0);
  });

  it('revokes an existing membership and returns the row without it', async () => {
    signIn(helper);
    const fake = await planBackend({
      grant: { user_id: TARGET_ID, tier: 'pro', expires_at: '2099-01-01T00:00:00.000Z' },
    });
    const response = await changeMembership(
      planRequest({ action: 'revoke', userId: TARGET_ID }, REVISION),
    );
    expect(response.status).toBe(200);
    expect((await body(response)).user.membership).toBeNull();
    expect(fake.data.react_mentor_memberships).toHaveLength(0);
    expect(fake.data.react_mentor_plan_grants).toHaveLength(0);
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({ action: 'membership_revoke' });
  });
});

describe('user list', () => {
  const past = new Date(Date.now() - DAY).toISOString();
  const future = new Date(Date.now() + 3 * DAY).toISOString();
  function seeded() {
    return backend(
      [
        owner,
        helper,
        learner,
        { ...other, banned_until: new Date(Date.now() + DAY).toISOString() },
      ],
      {
        react_mentor_effective_memberships: [
          {
            user_id: TARGET_ID,
            tier: 'pro',
            expires_at: future,
            granted_by: OWNER_ID,
            source: 'admin',
            grant_actor: OWNER_ID,
            grant_tier: 'pro',
            grant_expires_at: future,
            grant_revision: REVISION,
          },
          { user_id: OTHER_ID, tier: 'expert', expires_at: past, source: 'payment' },
        ],
      },
    );
  }
  const list = async (query = '') =>
    body(
      await listUsers(request(undefined, { url: 'https://example.test/api/admin/users' + query })),
    );
  const detail = (userId = TARGET_ID) =>
    getUser(request(), { params: Promise.resolve({ userId }) });

  it('shows the grant revision, payment and moderation of the requested user only', async () => {
    signIn(helper);
    const fake = await planBackend({
      grant: { user_id: TARGET_ID, tier: 'pro', expires_at: future, granted_by: OWNER_ID },
      payment: {
        user_id: TARGET_ID,
        tier: 'expert',
        expires_at: future,
        source: 'payment',
        provider: 'dodo',
        provider_customer_id: 'hidden-customer',
        provider_status: 'active',
      },
    });
    fake.data.react_mentor_tutor_strikes = [
      { user_id: TARGET_ID, strikes: 2, profanity_strikes: 1 },
    ];
    const response = await detail();
    expect(response.status).toBe(200);
    const result = await body(response);
    expect(result).toMatchObject({
      viewer: { id: ADMIN_ID, isOwner: false },
      user: {
        id: TARGET_ID,
        grant: { tier: 'pro', revision: REVISION, grantedByEmail: 'owner@example.test' },
        paid: { tier: 'expert', paymentManaged: true },
        membership: { tier: 'expert', source: 'payment' },
        moderation: { offTopicStrikes: 2, profanityStrikes: 1 },
      },
    });
    expect(JSON.stringify(result)).not.toContain('hidden-customer');
    expect((await detail('invalid')).status).toBe(404);
    expect((await detail(crypto.randomUUID())).status).toBe(404);
  });

  it.each(['error', 'rejection'])(
    'returns unavailable instead of claiming a missing user during an Auth outage (%s)',
    async (failure) => {
      signIn(owner);
      const fake = seeded();
      if (failure === 'rejection') {
        fake.spies.getUserById.mockRejectedValue(new Error('internal details'));
      } else {
        fake.spies.getUserById.mockResolvedValue({
          data: { user: null },
          error: { status: 503, message: 'internal details' },
        });
      }
      const requests = [
        detail(),
        changeMembership(planRequest({ action: 'grant', userId: TARGET_ID, tier: 'pro', days: 5 })),
        changeRole(request({ action: 'grant', userId: TARGET_ID })),
        changeBan(request({ action: 'ban', userId: TARGET_ID, days: 1 })),
        resetModeration(request({ action: 'reset', userId: TARGET_ID })),
        sendNotification(request({ userId: TARGET_ID, message: 'hi' })),
        deleteUser(request({ userId: TARGET_ID, confirmEmail: 'a@b.c' }, { method: 'DELETE' })),
      ];
      for (const response of await Promise.all(requests)) {
        expect(response.status).toBe(503);
        expect(await body(response)).toEqual({ error: 'unavailable' });
      }
      expect(fake.spies.updateUserById).not.toHaveBeenCalled();
      expect(fake.spies.deleteUser).not.toHaveBeenCalled();
      expect(fake.data.react_mentor_admin_audit).toHaveLength(0);
    },
  );

  it.each(['42P01', 'PGRST205'])(
    'reads legacy paid memberships only if the new view is absent (%s)',
    async (code) => {
      signIn(helper);
      const fake = backend([learner], {
        react_mentor_memberships: [
          { user_id: TARGET_ID, tier: 'pro', expires_at: future, source: 'payment' },
        ],
      });
      const from = vi.fn((name: string) =>
        name === 'react_mentor_effective_memberships'
          ? { select: () => ({ in: async () => ({ data: null, error: { code } }) }) }
          : fake.client.from(name),
      );
      mocks.admin.mockReturnValue({ ...fake.client, from });
      const result = await list('?filter=paid');
      expect(result.users).toMatchObject([
        { membership: { tier: 'pro', active: true, source: 'payment' } },
      ]);
      expect(from).toHaveBeenCalledWith('react_mentor_effective_memberships');
      expect(from).toHaveBeenCalledWith('react_mentor_memberships');
    },
  );

  it('does not misclassify subscriptions or send a free-tier broadcast after a failed lookup', async () => {
    signIn(owner);
    const fake = seeded();
    fake.failing.add('react_mentor_effective_memberships');
    expect((await listUsers(request())).status).toBe(503);
    expect((await detail()).status).toBe(503);
    const response = await sendNotification(
      request({ broadcast: true, audience: 'free', message: 'notice' }),
    );
    expect(response.status).toBe(503);
    expect(fake.data.react_mentor_notifications).toHaveLength(0);
    expect(fake.data.react_mentor_admin_audit).toHaveLength(0);
  });

  it('lists everyone with status, membership details and the viewer', async () => {
    signIn(owner);
    seeded();
    const result = await list();
    expect(result).toMatchObject({
      total: 4,
      filter: 'all',
      viewer: { id: OWNER_ID, isOwner: true },
    });
    const byId = Object.fromEntries(result.users.map((user: { id: string }) => [user.id, user]));
    expect(byId[OWNER_ID]).toMatchObject({ isOwner: true, isAdmin: true });
    expect(byId[TARGET_ID].membership).toMatchObject({
      active: true,
      daysLeft: 3,
      grantedByEmail: 'owner@example.test',
    });
    expect(byId[OTHER_ID].membership).toMatchObject({ active: false, daysLeft: 0 });
    expect(byId[OTHER_ID].bannedUntil).not.toBeNull();
  });

  it('filters by paid, expired, admins and banned, and searches by email on the server', async () => {
    signIn(helper);
    seeded();
    const ids = async (query: string) =>
      (await list(query)).users.map((user: { id: string }) => user.id).sort();
    expect(await ids('?filter=paid')).toEqual([TARGET_ID]);
    expect(await ids('?filter=expired')).toEqual([OTHER_ID]);
    expect(await ids('?filter=admins')).toEqual([OWNER_ID, ADMIN_ID].sort());
    expect(await ids('?filter=banned')).toEqual([OTHER_ID]);
    expect(await ids('?q=LEARNER')).toEqual([TARGET_ID]);
    expect(await ids('?q=example.test&filter=admins')).toEqual([OWNER_ID, ADMIN_ID].sort());
    expect((await list('?filter=everything')).filter).toBe('all');
    expect((await list('?q=helper')).viewer).toEqual({ id: ADMIN_ID, isOwner: false });
  });

  it('scope=users never mixes admins into the users table', async () => {
    signIn(owner);
    seeded();
    const ids = async (query: string) =>
      (await list(query)).users.map((user: { id: string }) => user.id).sort();
    expect(await ids('?scope=users')).toEqual([TARGET_ID, OTHER_ID].sort());
    expect(await ids('?scope=users&q=example.test')).toEqual([TARGET_ID, OTHER_ID].sort());
    expect(await ids('?scope=users&filter=paid')).toEqual([TARGET_ID]);
    expect((await list('?scope=users')).total).toBe(2);
  });
});

describe('account deletion', () => {
  const del = (payload: unknown) => deleteUser(request(payload, { method: 'DELETE' }));

  it('refuses without the exact email, for yourself, for admins and for the owner', async () => {
    signIn(helper);
    const fake = backend();
    expect((await del({ userId: TARGET_ID, confirmEmail: 'other@example.test' })).status).toBe(400);
    expect((await del({ userId: ADMIN_ID, confirmEmail: 'helper@example.test' })).status).toBe(403);
    expect((await del({ userId: 'bad', confirmEmail: 'x@example.test' })).status).toBe(400);
    signIn(owner);
    expect((await del({ userId: ADMIN_ID, confirmEmail: 'helper@example.test' })).status).toBe(403);
    expect(fake.spies.deleteUser).not.toHaveBeenCalled();
  });

  it('deletes after the email matches, ignoring case, and logs it', async () => {
    signIn(helper);
    const fake = backend(undefined, {
      react_mentor_memberships: [
        { user_id: TARGET_ID, tier: 'pro', expires_at: '2099-01-01T00:00:00.000Z' },
      ],
    });
    const response = await del({ userId: TARGET_ID, confirmEmail: ' LEARNER@example.TEST ' });
    expect(response.status).toBe(200);
    expect(await body(response)).toEqual({ deleted: true, userId: TARGET_ID });
    expect(fake.spies.deleteUser).toHaveBeenCalledWith(TARGET_ID);
    expect(fake.accounts.has(TARGET_ID)).toBe(false);
    expect(fake.data.react_mentor_memberships).toHaveLength(0);
    expect(fake.data.react_mentor_admin_audit[0]).toMatchObject({
      action: 'delete_user',
      target_email: 'learner@example.test',
    });
  });
});

describe('audit log', () => {
  it('returns the newest entries first with a bounded limit', async () => {
    signIn(helper);
    backend(undefined, {
      react_mentor_admin_audit: [
        {
          id: 'a',
          action: 'ban',
          actor_email: 'x',
          created_at: '2026-11-01T00:00:00Z',
          details: {},
        },
        {
          id: 'b',
          action: 'unban',
          actor_email: 'x',
          created_at: '2026-11-02T00:00:00Z',
          details: {},
        },
        {
          id: 'c',
          action: 'notify',
          actor_email: 'x',
          created_at: '2026-11-03T00:00:00Z',
          details: {},
        },
      ],
    });
    const url = (limit: string) => `https://example.test/api/admin/audit?limit=${limit}`;
    const two = await body(await readAudit(request(undefined, { url: url('2') })));
    expect(two.entries.map((entry: { id: string }) => entry.id)).toEqual(['c', 'b']);
    const all = await body(await readAudit(request(undefined, { url: url('abc') })));
    expect(all.entries).toHaveLength(3);
  });
});

it('limits integration status to verified admins and distinguishes disabled AI from missing budget', async () => {
  signIn(learner);
  expect((await integrationStatus(request())).status).toBe(403);
  expect(mocks.admin).not.toHaveBeenCalled();
  signIn(owner);
  mocks.admin.mockReturnValue(null);
  vi.stubEnv('AI_CHAT_PRIMARY_PROVIDER', 'gemini');
  vi.stubEnv('AI_CHAT_PRIMARY_KEY', 'chat-fixture');
  vi.stubEnv('AI_VOICE_PRIMARY_KEY', 'voice-fixture');
  vi.stubEnv('AI_DAILY_BUDGET_MICROUSD', '');
  try {
    vi.stubEnv('AI_TUTOR_ENABLED', 'false');
    expect(await body(await integrationStatus(request()))).toMatchObject({
      chat: 'disabled',
      voice: 'disabled',
    });
    vi.stubEnv('AI_TUTOR_ENABLED', 'true');
    const result = await body(await integrationStatus(request()));
    expect(result).toMatchObject({ chat: 'budget_missing', voice: 'budget_missing' });
    expect(JSON.stringify(result)).not.toContain('-fixture');
  } finally {
    vi.unstubAllEnvs();
  }
});

describe('private admin page session', () => {
  const origin = 'https://example.test';
  const path = origin + '/api/admin/page-session';
  const page = (cookie?: string) =>
    new NextRequest(origin + '/admin/users', {
      headers: cookie ? { cookie } : {},
    });
  const open = (source = origin) =>
    openAdminPage(
      new Request(path, {
        method: 'POST',
        headers: { origin: source, authorization: 'Bearer synthetic-admin-token' },
      }),
    );

  it('requires a same-origin MFA admin to open the server-rendered console', async () => {
    signIn(helper);
    expect((await open('https://other.test')).status).toBe(403);
    signIn(learner);
    expect((await open()).status).toBe(403);
    signIn(helper, { level: 'aal1' });
    expect((await open()).status).toBe(403);
    signIn(helper);
    const response = await open();
    expect(response.status).toBe(204);
    expect(response.headers.get('set-cookie')).toMatch(
      /Path=\/admin.*Max-Age=900.*Secure.*HttpOnly.*SameSite=strict/i,
    );
  });

  it('retains the exact browser origin when Next normalizes a loopback IP to localhost', async () => {
    signIn(owner);
    const local = (source: string, host = '127.0.0.1:3101') =>
      new Request('http://localhost:3101/api/admin/page-session', {
        method: 'POST',
        headers: { origin: source, host, authorization: 'Bearer synthetic-admin-token' },
      });
    expect((await openAdminPage(local('http://127.0.0.1:3101'))).status).toBe(204);
    expect((await openAdminPage(local('http://[::1]:3101', '[::1]:3101'))).status).toBe(204);
    expect((await openAdminPage(local('http://localhost:3101'))).status).toBe(403);
    expect((await openAdminPage(local('http://127.0.0.1:3102'))).status).toBe(403);
    expect((await openAdminPage(local('https://127.0.0.1:3101'))).status).toBe(403);
    expect(clearAdminPage(local('http://127.0.0.1:3101')).status).toBe(204);
    expect(clearAdminPage(local('http://other.test:3101', 'other.test:3101')).status).toBe(403);
  });

  it('rechecks revoked admin roles at the HTTP boundary and clears the page session', async () => {
    expect((await proxy(page())).status).toBe(404);
    const cookie = 'devatlas-admin-page=synthetic-admin-token';
    signIn(helper);
    expect((await proxy(page(cookie))).headers.get('x-middleware-next')).toBe('1');
    signIn(learner);
    const blocked = await proxy(page(cookie));
    expect(blocked.status).toBe(404);
    expect(blocked.headers.get('cache-control')).toContain('no-store');
    const cleared = clearAdminPage(new Request(path, { method: 'DELETE', headers: { origin } }));
    expect(cleared.headers.get('set-cookie')).toMatch(/Max-Age=0/i);
  });
});

it('only lists redacted Community reports for a verified MFA administrator', async () => {
  const data = [
    { message_id: 'synthetic-message-id', reason: 'spam', created_at: '2026-12-06T13:00:00Z' },
  ];
  const limit = vi.fn().mockResolvedValue({ data, error: null });
  const order = vi.fn().mockReturnValue({ limit });
  const select = vi.fn().mockReturnValue({ order });
  mocks.admin.mockReturnValue({ from: vi.fn().mockReturnValue({ select }) });
  signIn(learner);
  expect((await readCommunityReports(request())).status).toBe(403);
  expect(mocks.admin).not.toHaveBeenCalled();
  signIn(helper, { level: 'aal1' });
  expect((await readCommunityReports(request())).status).toBe(403);
  signIn(helper);
  const result = await readCommunityReports(request());
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('private, no-store');
  expect(await result.json()).toEqual({ reports: data });
  expect(select).toHaveBeenCalledWith('message_id,reason,created_at');
});
