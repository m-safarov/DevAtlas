import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { migrateSavedLocale } from '@/lib/locale';
import { isTelegramBotConfigured } from '@/lib/integrations/telegram-notify';
import { deliverTelegramNotification } from '@/lib/integrations/telegram-outbox';
import {
  TELEGRAM_NOTIFICATION_KINDS,
  TELEGRAM_NOTIFICATION_LANGUAGES,
} from '@/lib/integrations/telegram-preferences';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const maxDuration = 60;

const job = z.object({
  job_id: z.number().int().positive(),
  job_attempt: z.number().int().min(1).max(5),
});
const recipient = z.object({
  chat_id: z.number().int().positive().max(4503599627370495),
  // A queued notification can predate the current preference validator.
  language: z.preprocess((value) => migrateSavedLocale(value), z.enum(TELEGRAM_NOTIFICATION_LANGUAGES)),
  kind: z.enum(TELEGRAM_NOTIFICATION_KINDS),
});

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function POST(request: Request) {
  const verifier = process.env.TELEGRAM_OUTBOX_SECRET?.trim();
  if (!verifier || verifier.length < 32) return reply({ error: 'outbox_unavailable' }, 503);
  const proof = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from('Bearer ' + verifier);
  if (proof.length !== expected.length || !timingSafeEqual(proof, expected))
    return reply({ error: 'unauthorized' }, 401);

  const admin = getSupabaseAdminClient();
  if (!admin || !isTelegramBotConfigured()) return reply({ error: 'outbox_unavailable' }, 503);
  const claimed = await admin.rpc('devatlas_claim_telegram_notifications');
  const jobs = z.array(job).max(5).safeParse(claimed.data);
  if (claimed.error || !jobs.success) return reply({ error: 'outbox_unavailable' }, 503);

  const totals = { delivered: 0, deferred: 0, suppressed: 0, failed: 0, unresolved: 0 };
  for (const queued of jobs.data) {
    const prepared = await admin
      .rpc('devatlas_prepare_telegram_notification', queued)
      .maybeSingle();
    const target = recipient.safeParse(prepared.data);
    if (prepared.error || (prepared.data !== null && !target.success)) {
      totals.unresolved += 1;
      continue;
    }
    const result = target.success
      ? await deliverTelegramNotification(target.data)
      : {
          outcome: 'consent_changed',
          retrySeconds: 0,
        };
    const finished = await admin.rpc('devatlas_finish_telegram_notification', {
      ...queued,
      outcome: result.outcome,
      retry_seconds: result.retrySeconds,
    });
    if (finished.error || finished.data !== true) totals.unresolved += 1;
    else if (result.outcome === 'delivered') totals.delivered += 1;
    else if (result.outcome === 'consent_changed' || result.outcome === 'blocked')
      totals.suppressed += 1;
    else if (result.outcome === 'transient' && queued.job_attempt < 5) totals.deferred += 1;
    else totals.failed += 1;
  }
  return reply(totals, totals.unresolved ? 503 : 200);
}
