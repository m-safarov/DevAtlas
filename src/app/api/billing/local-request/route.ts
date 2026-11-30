import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import { allowProviderCall } from '@/lib/billing/billing-server';
import { communityResponse } from '@/lib/billing/community-server';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { notifyTelegramAdmin } from '@/lib/integrations/telegram-notify';

const LocalPaySchema = z.object({
  plan: z.enum(['pro', 'ultra']),
  provider: z.enum(['alif_mobi', 'korti_milli', 'dc_next', 'eskhata', 'other']),
  senderName: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(4).max(80),
  referenceCode: z.string().trim().min(3).max(80),
});

function localPayAccount() {
  return process.env.NEXT_PUBLIC_LOCAL_PAY_ACCOUNT?.trim() || '';
}

export async function GET() {
  const account = localPayAccount();
  const holder = process.env.NEXT_PUBLIC_LOCAL_PAY_HOLDER?.trim() || '';
  const telegramSupport = process.env.NEXT_PUBLIC_LOCAL_PAY_TELEGRAM?.trim() || '';
  return NextResponse.json({
    configured: Boolean(account),
    account,
    holder,
    telegramSupport,
    providers: ['alif_mobi', 'korti_milli', 'dc_next', 'eskhata'],
  });
}

export async function POST(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) {
    return communityResponse({ error: 'authentication_required' }, 401);
  }
  if (!localPayAccount()) return communityResponse({ error: 'billing_not_configured' }, 503);
  const admin = getSupabaseAdminClient();
  if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);

  let raw: unknown;
  try {
    raw = await readBoundedJson(request, 16_384);
  } catch (error) {
    const status = error instanceof RequestBodyError ? error.status : 400;
    return communityResponse({ error: 'invalid_json' }, status);
  }

  const parsed = LocalPaySchema.safeParse(raw);
  if (!parsed.success) return communityResponse({ error: 'validation_failed' }, 400);
  if (!allowProviderCall(user.id)) return communityResponse({ error: 'too_many_requests' }, 429);

  const receipt = parsed.data;
  const { data, error } = await admin
    .from('devatlas_local_payment_requests')
    .insert({
      user_id: user.id,
      plan: receipt.plan,
      provider: receipt.provider,
      sender_name: receipt.senderName,
      contact: receipt.contact,
      reference_code: receipt.referenceCode,
      status: 'pending',
    })
    .select('id')
    .single();
  if (error || typeof data?.id !== 'string') {
    return communityResponse({ error: 'service_unavailable' }, 503);
  }

  const telegramNotified = await notifyTelegramAdmin(
    `DevAtlas local payment receipt ${data.id} is pending. Verify the receipt before granting membership.`,
  );
  return communityResponse(
    { ok: true, status: 'pending', savedToDatabase: true, telegramNotified, persisted: true },
    202,
  );
}
