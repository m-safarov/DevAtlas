import { DEFAULT_LOCALE, LOCALES } from '@/lib/locale';
import { z } from 'zod';
import { MARKET_LABS } from '@/content/labs/marketplace';
import { authenticatedSession } from '@/lib/account/require-user';
import { isPrivilegedUser } from '@/lib/account/roles';
import { serverMembership } from '@/lib/billing/entitlements';
import { PLAN_IDS, planForTier, type PlanId } from '@/lib/billing/plans';

const localeSchema = z.enum(LOCALES);

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function requirePlan(request: Request, requiredPlan: Exclude<PlanId, 'start'>) {
  // Keep the account ban and MFA checks used by authenticatedUser. This endpoint
  // distinguishes an invalid session from an unavailable authentication service.
  const session = await authenticatedSession(request);
  if (!session.ok) {
    return session.status === 503
      ? respond({ error: 'service_unavailable' }, 503)
      : respond({ error: 'authentication_required' }, 401);
  }
  if (isPrivilegedUser(session.user)) return null;

  const membership = await serverMembership(session.client, session.user.id);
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
