import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import { telegramLinkHash } from '@/lib/integrations/telegram-link';
import { isTelegramBotConfigured } from '@/lib/integrations/telegram-notify';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

const response = (state: string, status = 200, href?: string) =>
  Response.json(
    { state, ...(href && { href }) },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  );

async function access(request: Request) {
  if (request.method !== 'GET' && request.headers.get('sec-fetch-site') === 'cross-site')
    return response('invalid_origin', 403);
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return response('unauthenticated', 401);
  const admin = getSupabaseAdminClient();
  if (!admin) return response('unavailable', 503);
  return { user, admin };
}

export async function GET(request: Request) {
  const context = await access(request);
  if (context instanceof Response) return context;
  const { user, admin } = context;
  const [account, challenge] = await Promise.all([
    admin
      .from('devatlas_telegram_accounts')
      .select('linked_at')
      .eq('user_id', user.id)
      .maybeSingle(),
    admin
      .from('devatlas_telegram_link_challenges')
      .select('expires_at,telegram_user_id,failed_attempts')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);
  if (account.error || challenge.error) return response('unavailable', 503);
  if (account.data) return response('connected');
  if (!challenge.data) return response('disconnected');
  if (Date.parse(challenge.data.expires_at) <= Date.now() || challenge.data.failed_attempts >= 5)
    return response('expired_or_used');
  return response(challenge.data.telegram_user_id ? 'awaiting_confirmation' : 'waiting');
}

export async function POST(request: Request) {
  const context = await access(request);
  if (context instanceof Response) return context;
  const { user, admin } = context;
  const bot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') ?? '';
  if (!/^[A-Za-z0-9_]{5,32}$/.test(bot) || !isTelegramBotConfigured())
    return response('unavailable', 503);

  const challenge = randomBytes(24).toString('base64url');
  const { data, error } = await admin.rpc('devatlas_begin_telegram_link', {
    account_id: user.id,
    link_hash: telegramLinkHash(challenge),
  });
  if (error) return response('unavailable', 503);
  if (data === 'already_linked') return response('already_linked', 409);
  if (data === 'rate_limited') return response('rate_limited', 429);
  if (data !== 'waiting') return response('unavailable', 503);
  return response('waiting', 201, 'https://t.me/' + bot + '?start=link_' + challenge);
}

const proof = z.object({ code: z.string().regex(/^\d{8}$/) }).strict();

export async function PUT(request: Request) {
  const context = await access(request);
  if (context instanceof Response) return context;
  const { user, admin } = context;
  let payload: unknown;
  try {
    payload = await readBoundedJson(request, 256);
  } catch (error) {
    return response('invalid_code', error instanceof RequestBodyError ? error.status : 400);
  }
  const parsed = proof.safeParse(payload);
  if (!parsed.success) return response('invalid_code', 400);

  const { data, error } = await admin.rpc('devatlas_confirm_telegram_link', {
    account_id: user.id,
    confirmation_hash: telegramLinkHash(parsed.data.code),
  });
  if (error) return response('unavailable', 503);
  if (data === 'connected') return response('connected');
  if (data === 'invalid_code') return response('invalid_code', 400);
  if (data === 'waiting' || data === 'already_linked' || data === 'expired_or_used')
    return response(data, 409);
  return response('unavailable', 503);
}

export async function DELETE(request: Request) {
  const context = await access(request);
  if (context instanceof Response) return context;
  const { user, admin } = context;
  const { error } = await admin.rpc('devatlas_disconnect_telegram_link', { account_id: user.id });
  return error ? response('unavailable', 503) : response('disconnected');
}
