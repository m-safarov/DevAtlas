import { createHmac, timingSafeEqual } from 'node:crypto';

export const REFERRAL_COOKIE = 'devatlas-invite';
export const REFERRAL_MARKER = 'devatlas-pending-invite';
export const REFERRAL_WINDOW_SECONDS = 14 * 86_400;
export const REFERRAL_CODE = /^[a-f0-9]{32}$/;

export function referralSigningKey() {
  const key = process.env.DEVATLAS_REFERRAL_SIGNING_KEY?.trim();
  return key && key.length >= 32 ? key : null;
}

function signature(value: string, key: string) {
  return createHmac('sha256', key).update('devatlas-invite:' + value).digest();
}

export function signedReferralLink(code: string, captured: number, key: string) {
  const value = `${code}.${captured}`;
  return `${value}.${signature(value, key).toString('hex')}`;
}

export function verifyReferralLink(value: string, key: string, now = Date.now()) {
  const [code, time, digest, extra] = value.split('.');
  if (extra !== undefined || !REFERRAL_CODE.test(code) || !/^\d{13}$/.test(time) ||
      !/^[a-f0-9]{64}$/.test(digest)) return null;
  const captured = Number(time);
  if (captured > now || captured < now - REFERRAL_WINDOW_SECONDS * 1_000 ||
      !timingSafeEqual(signature(`${code}.${time}`, key), Buffer.from(digest, 'hex'))) return null;
  return { code, capturedAt: new Date(captured).toISOString() };
}
