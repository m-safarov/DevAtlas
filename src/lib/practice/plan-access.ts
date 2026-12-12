import { authenticatedUser } from '@/lib/account/require-user';
import { isOwnerUser, isPrivilegedUser } from '@/lib/account/roles';
import { serverMembership } from '@/lib/billing/entitlements';
import { FEATURE_PLAN, planForTier, planIncludes, type PlanFeature } from '@/lib/billing/plans';
import { getSupabaseServerClient } from '@/lib/supabase/server';

function deny(error: string, status: number, feature: PlanFeature) {
  return Response.json(
    { error, ...(status === 403 ? { requiredPlan: FEATURE_PLAN[feature] } : {}) },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export type FeaturePlanAccessResult =
  | { denial: Response; userId?: never; isPrivileged?: never; isOwner?: never }
  | { denial: null; userId: string | null; isPrivileged: boolean; isOwner: boolean };

export async function featurePlanAccess(
  request: Request,
  feature: PlanFeature,
): Promise<FeaturePlanAccessResult> {
  if (typeof window !== 'undefined') throw new Error('Practice plan check is server-only');
  const authorization = request.headers.get('authorization') ?? '';
  const client = getSupabaseServerClient(authorization || undefined);
  if (!client)
    return process.env.NODE_ENV === 'production'
      ? { denial: deny('service_unavailable', 503, feature) }
      : { denial: null, userId: null, isPrivileged: false, isOwner: false };
  if (!authorization.startsWith('Bearer ') || !authorization.slice(7).trim())
    return { denial: deny('authentication_required', 401, feature) };
  try {
    const user = await authenticatedUser(request);
    if (!user) return { denial: deny('authentication_required', 401, feature) };
    // Server-verified owner and admin accounts always have unrestricted platform access.
    if (isPrivilegedUser(user)) {
      return { denial: null, userId: user.id, isPrivileged: true, isOwner: isOwnerUser(user) };
    }
    const membership = await serverMembership(client, user.id);
    if (!membership.available) return { denial: deny('service_unavailable', 503, feature) };
    if (!planIncludes(planForTier(membership.tier), feature))
      return { denial: deny('membership_required', 403, feature) };
    return { denial: null, userId: user.id, isPrivileged: false, isOwner: false };
  } catch {
    return { denial: deny('service_unavailable', 503, feature) };
  }
}
