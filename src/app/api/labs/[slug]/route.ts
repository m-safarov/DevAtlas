import { DEFAULT_LOCALE, LOCALES } from '@/lib/locale';
import { z } from 'zod';
import { MARKET_LABS } from '@/content/labs/marketplace';
import { activeBan, isPrivilegedUser } from '@/lib/account/admin-users';
import { serverMembership } from '@/lib/billing/entitlements';
import { PLAN_IDS, planForTier, type PlanId } from '@/lib/billing/plans';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const localeSchema = z.enum(LOCALES);

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function requirePlan(request: Request, requiredPlan: Exclude<PlanId, 'start'>) {
  const authorization = request.headers.get('authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token) return respond({ error: 'authentication_required' }, 401);

  const client = getSupabaseServerClient('Bearer ' + token);
  if (!client) return respond({ error: 'service_unavailable' }, 503);

  // Keep the account ban and MFA checks used by authenticatedUser. This endpoint
  // distinguishes an invalid session from an unavailable authentication service.
  const { data, error } = await client.auth.getUser(token);
  if (error) {
    if (error.status && [400, 401, 403, 404].includes(error.status))
      return respond({ error: 'authentication_required' }, 401);
    return respond({ error: 'service_unavailable' }, 503);
  }
  if (!data.user || activeBan(data.user)) return respond({ error: 'authentication_required' }, 401);

  const allowed = await client.rpc('react_mentor_session_allowed');
  if (allowed.error) return respond({ error: 'service_unavailable' }, 503);
  if (allowed.data !== true) return respond({ error: 'authentication_required' }, 401);
  if (isPrivilegedUser(data.user)) return null;

  const membership = await serverMembership(client, data.user.id);
  if (!membership.available) return respond({ error: 'service_unavailable' }, 503);
  const actualPlan = planForTier(membership.tier);
  if (PLAN_IDS.indexOf(actualPlan) < PLAN_IDS.indexOf(requiredPlan))
    return respond({ error: 'membership_required', requiredPlan }, 403);
  return null;
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const locale = localeSchema.safeParse(new URL(request.url).searchParams.get('locale') ?? DEFAULT_LOCALE);
    if (!locale.success) return respond({ error: 'invalid_locale' }, 400);

    const { slug } = await params;
    const lab = MARKET_LABS.find((item) => item.slug === slug);
    if (!lab) return respond({ error: 'lab_not_found' }, 404);

    if (lab.plan !== 'start') {
      const denied = await requirePlan(request, lab.plan);
      if (denied) return denied;
    }

    const language = locale.data;
    return respond({
      slug: lab.slug,
      plan: lab.plan,
      kind: lab.kind,
      title: lab.title[language],
      summary: lab.summary[language],
      lessons: lab.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title[language],
        teaching: lesson.teaching[language],
        task: lesson.task[language],
        hint: lesson.hint[language],
        starter: lesson.starter,
        tests: lesson.tests.map(({ setup, args, expected }) => ({ setup, args, expected })),
      })),
    });
  } catch {
    return respond({ error: 'service_unavailable' }, 503);
  }
}
