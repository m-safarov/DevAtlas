import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import {
  TELEGRAM_NOTIFICATION_KINDS,
  TELEGRAM_NOTIFICATION_LANGUAGES,
} from '@/lib/integrations/telegram-preferences';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

const selection = z
  .object({
    kind: z.enum(TELEGRAM_NOTIFICATION_KINDS),
    enabled: z.boolean(),
    language: z.enum(TELEGRAM_NOTIFICATION_LANGUAGES),
  })
  .strict();

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function currentAccount(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return reply({ error: 'authentication_required' }, 401);
  const admin = getSupabaseAdminClient();
  if (!admin) return reply({ error: 'unavailable' }, 503);

  const link = await admin
    .from('devatlas_telegram_accounts')
    .select('linked_at,notifications_blocked_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (link.error) return reply({ error: 'unavailable' }, 503);
  if (!link.data) return reply({ error: 'not_connected' }, 409);
  return {
    user,
    admin,
    linkTime: link.data.linked_at,
    blocked: Boolean(link.data.notifications_blocked_at),
  };
}

export async function GET(request: Request) {
  const account = await currentAccount(request);
  if (account instanceof Response) return account;
  const { data, error } = await account.admin
    .from('devatlas_telegram_preferences')
    .select('kind,enabled')
    .eq('user_id', account.user.id);
  if (error) return reply({ error: 'unavailable' }, 503);
  const enabled = (data ?? [])
    .filter((option) => option.enabled === true)
    .map((option) => option.kind);
  return reply({ enabled, blocked: account.blocked });
}

export async function PUT(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return reply({ error: 'invalid_origin' }, 403);
  const account = await currentAccount(request);
  if (account instanceof Response) return account;

  let data: unknown;
  try {
    data = await readBoundedJson(request, 512);
  } catch (error) {
    return reply(
      { error: 'invalid_preferences' },
      error instanceof RequestBodyError ? error.status : 400,
    );
  }
  const parsed = selection.safeParse(data);
  if (!parsed.success) return reply({ error: 'invalid_preferences' }, 400);
  const saved = await account.admin.rpc('devatlas_set_telegram_preference', {
    account_id: account.user.id,
    link_time: account.linkTime,
    notification_kind: parsed.data.kind,
    enabled: parsed.data.enabled,
    language: parsed.data.language,
  });
  if (saved.error) return reply({ error: 'unavailable' }, 503);
  if (saved.data !== true) return reply({ error: 'not_connected' }, 409);
  return reply({ kind: parsed.data.kind, enabled: parsed.data.enabled });
}
