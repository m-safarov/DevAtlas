import { NextRequest, NextResponse } from 'next/server';
import { authenticatedUser } from '@/lib/account/require-user';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { REFERRAL_COOKIE, REFERRAL_MARKER, referralSigningKey, verifyReferralLink } from '@/lib/referral-link';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { checkSubmissionLimit } from '@/lib/security/submission-limit';

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

async function status(request: Request, rotate: boolean) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return reply({ error: 'authentication_required' }, 401);
  if (!user.email_confirmed_at) return reply({ error: 'email_unverified' }, 403);
  const admin = getSupabaseAdminClient();
  if (!referralSigningKey() || !admin) return reply({ error: 'referrals_unavailable' }, 503);
  if (rotate) {
    const limited = await checkSubmissionLimit(request, 'referral', user.id);
    if (limited) return limited;
  }
  const { data, error } = await admin.rpc('devatlas_referral_status', {
    account_id: user.id,
    rotate,
  });
  return error || !data ? reply({ error: 'referrals_unavailable' }, 503) : reply(data);
}

export async function GET(request: Request) {
  return status(request, false);
}

export async function POST(request: NextRequest) {
  let action: unknown;
  try {
    const body = await readBoundedJson(request, 512);
    action = body && typeof body === 'object' && 'action' in body ? body.action : null;
  } catch (cause) {
    return reply({ error: 'invalid_referral_action' }, cause instanceof RequestBodyError ? cause.status : 400);
  }
  if (action === 'rotate') return status(request, true);
  if (action !== 'claim') return reply({ error: 'invalid_referral_action' }, 400);

  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return reply({ error: 'authentication_required' }, 401);
  const key = referralSigningKey();
  const admin = getSupabaseAdminClient();
  if (!key || !admin) return reply({ error: 'referrals_unavailable' }, 503);
  const limited = await checkSubmissionLimit(request, 'referral', user.id);
  if (limited) return limited;
  const cookie = request.cookies.get(REFERRAL_COOKIE)?.value;
  const captured = cookie ? verifyReferralLink(cookie, key) : null;
  let attribution = 'invalid_code';
  if (captured) {
    const { data, error } = await admin.rpc('devatlas_claim_referral', {
      learner_id: user.id,
      link_code: captured.code,
      captured_at: captured.capturedAt,
    });
    if (error || typeof data !== 'string') return reply({ error: 'referrals_unavailable' }, 503);
    attribution = data;
  }
  const response = reply({ attribution });
  if (attribution !== 'unverified') {
    response.cookies.delete(REFERRAL_COOKIE);
    response.cookies.delete(REFERRAL_MARKER);
  }
  return response;
}
