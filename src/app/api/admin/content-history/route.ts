import { requireAdmin } from '@/lib/account/require-admin';
import { json } from '@/lib/account/admin-users';
import { revisionsEnabled } from '@/lib/courses/published-revisions';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ error: check.error }, check.status);
  if (!revisionsEnabled()) return json({ error: 'content_not_enabled' }, 503);
  const admin = getSupabaseAdminClient();
  if (!admin) return json({ error: 'unavailable' }, 503);
  const pages = new URL(request.url).searchParams.getAll('page');
  const raw = pages[0] ?? '1';
  if (pages.length > 1 || !/^[1-9]\d{0,4}$/.test(raw))
    return json({ error: 'invalid_request' }, 400);
  const page = Number(raw),
    size = 20;
  try {
    const rows = await admin
      .from('devatlas_content_revisions')
      .select('course_id,record_id,revision,operation,actor_id,created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('course_id')
      .order('record_id')
      .order('revision', { ascending: false })
      .range((page - 1) * size, page * size - 1);
    return rows.error
      ? json({ error: 'unavailable' }, 503)
      : json({ items: rows.data, total: rows.count ?? 0, page, size });
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}
