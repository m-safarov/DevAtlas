import { z } from 'zod';
import { requireAdmin } from '@/lib/account/require-admin';
import {
  forbiddenReason,
  json,
  loadAdminUser,
  parseBody,
  requireAdminTarget,
} from '@/lib/account/admin-users';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

// "expert" is stored for the Ultra plan.
const target = { userId: z.uuid(), expectedRevision: z.uuid().nullable() };
const days = z.number().int().min(1).max(3660);
const Body = z.discriminatedUnion('action', [
  z.strictObject({ ...target, action: z.literal('grant'), tier: z.enum(['pro', 'expert']), days }),
  z.strictObject({ ...target, action: z.literal('extend'), days }),
  z.strictObject({ ...target, action: z.literal('shorten'), days }),
  z.strictObject({ ...target, action: z.literal('revoke') }),
]);

const errors = new Map<string, number>([
  ['no_membership', 404],
  ['user_not_found', 404],
  ['membership_expired', 409],
  ['request_conflict', 409],
  ['stale_grant', 409],
  ['owner_protected', 403],
  ['admin_required', 403],
  ['invalid_request', 400],
]);

/**
 * Admin-only: give, extend or cancel a paid membership. Service role stays on the server.
 * The response carries the updated user so the panel replaces just that row.
 * Manual grants are independent of any subscription managed by a payment provider.
 */
export async function POST(request: Request) {
  const check = await requireAdmin(request);
  if (!check.ok) return json({ error: check.error }, check.status);
  const parsed = await parseBody(request, Body, 1024);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const requestId = z.uuid().safeParse(request.headers.get('Idempotency-Key'));
  if (!requestId.success) return json({ error: 'idempotency_key_required' }, 400);

  const admin = getSupabaseAdminClient();
  if (!admin) return json({ error: 'unavailable' }, 503);

  const target = await requireAdminTarget(admin, body.userId);
  if (!target.ok) return target.response;
  // Shortening takes paid time away, so it follows the same owner protection as revoking.
  // The audit log stores it as an extension with negative days (no schema change needed).
  const action =
    body.action === 'shorten' ? 'membership_extend' : (`membership_${body.action}` as const);
  const reason = forbiddenReason(
    check.user,
    target.user,
    body.action === 'shorten' ? 'membership_revoke' : action,
  );
  if (reason) return json({ error: reason }, 403);

  // A payment webhook or another admin may have changed this row since it was read.
  // Serialize the grant, audit and recipient event together. The payment always survives.
  try {
    const result = await admin.rpc('devatlas_change_plan_grant', {
      p_id: requestId.data,
      p_actor: check.user.id,
      p_user: body.userId,
      p_action: body.action,
      p_tier: body.action === 'grant' ? body.tier : null,
      p_days: body.action === 'revoke' ? null : body.days,
      p_expected_revision: body.expectedRevision,
    });
    if (result.error) return json({ error: 'unavailable' }, 503);
    if (result.data !== 'applied') {
      const status = errors.get(result.data);
      return status ? json({ error: result.data }, status) : json({ error: 'unavailable' }, 503);
    }
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
  const user = await loadAdminUser(admin, body.userId, check.user).catch(() => null);
  return json({ user, requestId: requestId.data });
}
