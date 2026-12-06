import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  REFERRAL_CODE,
  REFERRAL_COOKIE,
  REFERRAL_MARKER,
  REFERRAL_WINDOW_SECONDS,
  referralSigningKey,
  signedReferralLink,
  verifyReferralLink,
} from '@/lib/referral-link';

export async function GET(request: NextRequest, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const key = referralSigningKey();
  const admin = getSupabaseAdminClient();
  if (!key || !admin || !REFERRAL_CODE.test(code))
    return NextResponse.redirect(new URL('/start', request.url));
  const active = await admin.rpc('devatlas_referral_active', { link_code: code });
  if (active.error || active.data !== true)
    return NextResponse.redirect(new URL('/start', request.url));
  const response = NextResponse.redirect(new URL('/login', request.url));
  response.headers.set('Cache-Control', 'private, no-store');
  const options = {
    maxAge: REFERRAL_WINDOW_SECONDS,
    path: '/',
    sameSite: 'lax' as const,
    secure: request.nextUrl.protocol === 'https:',
  };
  // The first validly signed landing wins until claimed or expired.
  const previous = request.cookies.get(REFERRAL_COOKIE)?.value;
  if (!previous || !verifyReferralLink(previous, key)) {
    response.cookies.set(REFERRAL_COOKIE, signedReferralLink(code, Date.now(), key), {
      ...options,
      httpOnly: true,
    });
  }
  response.cookies.set(REFERRAL_MARKER, '1', options);
  return response;
}
