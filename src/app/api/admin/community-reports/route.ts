import { requireAdmin } from '@/lib/account/require-admin';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function GET(request: Request) {
  const check = await requireAdmin(request);
  if (!check.ok) return response({ error: check.error }, check.status);
  const client = getSupabaseAdminClient();
  if (!client) return response({ error: 'unavailable' }, 503);
  const { data, error } = await client.from('devatlas_chat_reports')
    .select('message_id,reason,created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  return error ? response({ error: 'unavailable' }, 503) : response({ reports: data });
}
