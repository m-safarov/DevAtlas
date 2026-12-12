import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { supabaseSigningKey } from '@/lib/supabase/secret';

const limits = {
  program: { client: 3, global: 30 },
  arena: { client: 12, global: 240 },
  showcase: { client: 3, global: 60 },
  referral: { client: 30, global: 600 },
  runner: { client: 6, global: 60 },
};

// Telegram-only installations can receive program applications without a database.
let telegramWindow = { minute: -1, hits: 0 };

export async function checkSubmissionLimit(
  request: Request,
  action: keyof typeof limits,
  accountId?: string,
) {
  // Fetch Metadata reflects the browser origin even behind a TLS-terminating proxy.
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'invalid_origin' }, { status: 403 });
  }
  const admin = getSupabaseAdminClient();
  let allowed: boolean;
  if (admin) {
    const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : null;
    const secret = supabaseSigningKey();
    const subject = accountId || (ip && isIP(ip) ? ip : null);
    const bucket =
      subject && secret
        ? createHmac('sha256', secret)
            .update('submission:' + subject)
            .digest()
            .readUInt16BE() % 4096
        : null;
    const { data, error } = await admin.rpc('devatlas_allow_submission', {
      p_action: action,
      p_bucket: bucket,
      p_client_limit: limits[action].client,
      p_global_limit: limits[action].global,
    });
    if (error || typeof data !== 'boolean') {
      return Response.json({ error: 'temporarily_unavailable' }, { status: 503 });
    }
    allowed = data;
  } else {
    if (action === 'runner')
      return Response.json({ error: 'temporarily_unavailable' }, { status: 503 });
    if (action !== 'program') return null;
    const minute = Math.floor(Date.now() / 60000);
    if (telegramWindow.minute !== minute) telegramWindow = { minute, hits: 0 };
    allowed = ++telegramWindow.hits <= limits.program.client;
  }
  return allowed
    ? null
    : Response.json(
        { error: 'rate_limited' },
        {
          status: 429,
          headers: { 'Retry-After': '60' },
        },
      );
}
