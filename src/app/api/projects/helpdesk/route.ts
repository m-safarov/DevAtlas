import { DEFAULT_LOCALE, LOCALES } from '@/lib/locale';
import { z } from 'zod';
import { HELPDESK_CHAPTERS } from '@/content/projects/helpdesk';
import { isPrivilegedUser } from '@/lib/account/admin-users';
import { authenticatedUser } from '@/lib/account/require-user';
import { serverMembership } from '@/lib/billing/entitlements';
import { planForTier, planIncludes } from '@/lib/billing/plans';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const evidenceTable = 'devatlas_helpdesk_evidence';
const evidenceFields = 'chapter_id,url,notes,checks,updated_at';
const localeSchema = z.enum(LOCALES);
const evidenceSchema = z.strictObject({
  chapterId: z.string().max(80),
  url: z.string().trim().max(2048),
  notes: z
    .string()
    .trim()
    .max(1500)
    .refine((value) => !value.includes('\0')),
  checks: z.array(z.number().int().min(0).max(31)).max(32),
});

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function authorize(request: Request) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ') || !authorization.slice(7).trim()) {
    return respond({ error: 'authentication_required' }, 401);
  }
  const client = getSupabaseServerClient(authorization);
  if (!client) return respond({ error: 'service_unavailable' }, 503);
  const user = await authenticatedUser(request);
  if (!user) return respond({ error: 'authentication_required' }, 401);
  if (isPrivilegedUser(user)) return { client, userId: user.id, plan: 'ultra' } as const;

  const membership = await serverMembership(client, user.id);
  if (!membership.available) return respond({ error: 'service_unavailable' }, 503);
  const plan = planForTier(membership.tier);
  if (plan === 'start' || !planIncludes(plan, 'helpdeskWorkspace')) {
    return respond({ error: 'membership_required', requiredPlan: 'pro' }, 403);
  }
  return { client, userId: user.id, plan };
}

function evidenceView(row: {
  chapter_id: string;
  url: string;
  notes: string;
  checks: number[];
  updated_at: string;
}) {
  return {
    chapterId: row.chapter_id,
    url: row.url,
    notes: row.notes,
    checks: row.checks,
    updatedAt: row.updated_at,
  };
}

function normalizeUrl(value: string) {
  if (!value) return '';
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password || url.href.length > 2048) return null;
    return url.href;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const access = await authorize(request);
    if (access instanceof Response) return access;
    const locale = localeSchema.safeParse(new URL(request.url).searchParams.get('locale') ?? DEFAULT_LOCALE);
    if (!locale.success) return respond({ error: 'invalid_locale' }, 400);

    const allowOperations = planIncludes(access.plan, 'helpdeskOperations');
    const chapters = HELPDESK_CHAPTERS.filter(
      (chapter) => chapter.plan === 'start' || allowOperations,
    ).map((chapter) => ({
      id: chapter.id,
      hint: chapter.content[locale.data].hint,
      example: chapter.example,
      minutes: chapter.minutes,
      ...(chapter.plan === 'ultra' ? { content: chapter.content[locale.data] } : {}),
    }));
    const { data, error } = await access.client
      .from(evidenceTable)
      .select(evidenceFields)
      .eq('user_id', access.userId)
      .in(
        'chapter_id',
        chapters.map((chapter) => chapter.id),
      );
    if (error) return respond({ error: 'service_unavailable' }, 503);
    return respond({ plan: access.plan, chapters, evidence: (data ?? []).map(evidenceView) });
  } catch {
    return respond({ error: 'service_unavailable' }, 503);
  }
}

export async function PUT(request: Request) {
  try {
    const access = await authorize(request);
    if (access instanceof Response) return access;
    const submission = evidenceSchema.safeParse(await readBoundedJson(request, 16_384));
    if (!submission.success) return respond({ error: 'invalid_evidence' }, 400);

    const { chapterId, notes, checks } = submission.data;
    const chapter = HELPDESK_CHAPTERS.find((item) => item.id === chapterId);
    if (!chapter) return respond({ error: 'chapter_not_found' }, 404);
    if (chapter.plan === 'ultra' && !planIncludes(access.plan, 'helpdeskOperations')) {
      return respond({ error: 'membership_required', requiredPlan: 'ultra' }, 403);
    }
    const url = normalizeUrl(submission.data.url);
    if (url === null || checks.some((index) => index >= chapter.content.en.checks.length)) {
      return respond({ error: 'invalid_evidence' }, 400);
    }

    const admin = getSupabaseAdminClient();
    if (!admin) return respond({ error: 'service_unavailable' }, 503);
    const { data, error } = await admin
      .from(evidenceTable)
      .upsert(
        {
          user_id: access.userId,
          chapter_id: chapterId,
          url,
          notes,
          checks: [...new Set(checks)].sort((a, b) => a - b),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,chapter_id' },
      )
      .select(evidenceFields)
      .single();
    if (error || !data) return respond({ error: 'service_unavailable' }, 503);
    return respond({ evidence: evidenceView(data) });
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return respond(
        { error: error.status === 413 ? 'request_too_large' : 'invalid_evidence' },
        error.status,
      );
    }
    return respond({ error: 'service_unavailable' }, 503);
  }
}
