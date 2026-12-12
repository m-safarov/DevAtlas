import { requireAdmin } from '@/lib/account/require-admin';
import { AUDIT, json } from '@/lib/account/admin-users';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { revisionsEnabled } from '@/lib/courses/published-revisions';
import { tutorIntegrationStatus } from '@/lib/tutor/integration-status';

export async function GET(request: Request) {
  const actor = await requireAdmin(request);
  if (!actor.ok) return json({ error: actor.error }, actor.status);
  const admin = getSupabaseAdminClient();
  const db = admin && (await admin.from(AUDIT).select('id').limit(1));
  const cms =
    revisionsEnabled() &&
    admin &&
    (await admin.from('devatlas_content_records').select('record_id').limit(1));
  return json({
    database: db && !db.error ? 'reachable' : 'unavailable',
    revisions: !revisionsEnabled() ? 'disabled' : cms && !cms.error ? 'reachable' : 'unavailable',
    telegram: process.env.TELEGRAM_BOT_TOKEN ? 'configured' : 'missing',
    ...tutorIntegrationStatus(),
    runtime: ['production', 'preview', 'development'].includes(process.env.VERCEL_ENV ?? '')
      ? process.env.VERCEL_ENV
      : 'local',
  });
}
