import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/account/require-admin';
import { isOwnerUser, json, parseBody } from '@/lib/account/admin-users';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { editorSource } from '@/lib/courses/editor-source';
import {
  digestFields,
  makeSnapshot,
  publishedFields,
  type Snapshot,
} from '@/lib/courses/editor-fields';
import { revisionsEnabled } from '@/lib/courses/published-revisions';
import { isCourseId } from '@/lib/courses/ids';

type Context = { params: Promise<{ courseId: string }> };
const record = z.string().regex(/^(?:course|(?:lesson|practice|quiz)\/[a-zA-Z0-9_-]{1,160})$/);
const body = z.strictObject({
  record,
  base: z.string().regex(/^[a-f0-9]{64}$/),
  expected: z.number().int().nonnegative(),
  action: z.enum(['preview', 'save', 'publish', 'restore']),
  fields: z.record(z.string().max(200), z.string().max(32000)),
  restore: z.number().int().nonnegative().optional(),
});
async function access(request: Request, context: Context) {
  const check = await requireAdmin(request);
  if (!check.ok) return { response: json({ error: check.error }, check.status) } as const;
  const { courseId } = await context.params;
  if (!isCourseId(courseId)) return { response: json({ error: 'not_found' }, 404) } as const;
  if (!revisionsEnabled())
    return { response: json({ error: 'content_not_enabled' }, 503) } as const;
  const admin = getSupabaseAdminClient();
  if (!admin) return { response: json({ error: 'unavailable' }, 503) } as const;
  return { admin, courseId, user: check.user } as const;
}
export async function GET(request: Request, context: Context) {
  const ctx = await access(request, context);
  if (ctx.response) return ctx.response;
  const query = new URL(request.url).searchParams;
  const days = query.getAll('day');
  const selectors = query.getAll('record');
  if (
    days.length + selectors.length > 1 ||
    (days.length && !/^[1-9]\d{0,2}$/.test(days[0])) ||
    (selectors.length && !record.safeParse(selectors[0]).success)
  )
    return json({ error: 'invalid_request' }, 400);
  const day = days.length ? Number(days[0]) : undefined;
  const key = selectors[0] ?? (day ? '' : 'course');
  try {
    const { selected, records } = await editorSource(ctx.courseId, key, day);
    if (!selected) return json({ error: 'not_found' }, 404);
    const history = await ctx.admin
      .from('devatlas_content_revisions')
      .select('revision,operation,created_at,actor_id')
      .eq('course_id', ctx.courseId)
      .eq('record_id', selected.id)
      .order('revision', { ascending: false })
      .limit(50);
    if (history.error) return json({ error: 'unavailable' }, 503);
    const latest = history.data[0]?.revision as number | undefined;
    let snapshot: Snapshot | undefined;
    if (latest) {
      const row = await ctx.admin
        .from('devatlas_content_revisions')
        .select('snapshot')
        .eq('course_id', ctx.courseId)
        .eq('record_id', selected.id)
        .eq('revision', latest)
        .single();
      if (row.error) return json({ error: 'unavailable' }, 503);
      snapshot = row.data.snapshot;
    }
    const base = digestFields(selected.fields);
    const overrides = publishedFields(selected.fields, snapshot);
    return json({
      records,
      id: selected.id,
      title: selected.title,
      base,
      expected: latest ?? 0,
      canEdit: isOwnerUser(ctx.user),
      overrides: overrides ?? {},
      fields: { ...selected.fields, ...overrides },
      sourceChanged: Boolean(latest && !overrides),
      history: history.data,
    });
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}

export async function POST(request: Request, context: Context) {
  const ctx = await access(request, context);
  if (ctx.response) return ctx.response;
  if (!isOwnerUser(ctx.user)) return json({ error: 'owner_required' }, 403);
  const parsed = await parseBody(request, body, 512 * 1024);
  if (!parsed.ok) return parsed.response;
  const input = parsed.data;
  if (
    input.action === 'restore'
      ? input.restore === undefined || input.restore > input.expected
      : input.restore !== undefined
  )
    return json({ error: 'invalid_request' }, 400);
  try {
    const { selected } = await editorSource(ctx.courseId, input.record);
    if (!selected) return json({ error: 'not_found' }, 404);
    if (digestFields(selected.fields) !== input.base) return json({ error: 'source_changed' }, 409);
    let snapshot: Snapshot;
    try {
      snapshot = makeSnapshot(selected.fields, input.action === 'restore' ? {} : input.fields);
    } catch {
      return json({ error: 'invalid_fields' }, 422);
    }
    if (input.action === 'preview')
      return json({ fields: { ...selected.fields, ...snapshot.fields } });
    const saved = await ctx.admin.rpc('devatlas_revise_content', {
      p_course: ctx.courseId,
      p_record: input.record,
      p_expected: input.expected,
      p_actor: ctx.user.id,
      p_action: input.action,
      p_snapshot: snapshot,
      p_restore: input.restore ?? null,
    });
    if (saved.error) {
      const { code, message } = saved.error;
      if (code === '40001')
        return json(
          { error: message === 'source_changed' ? 'source_changed' : 'revision_conflict' },
          409,
        );
      if (code === '42501' && message === 'owner_required')
        return json({ error: 'owner_required' }, 403);
      return json({ error: 'unavailable' }, 503);
    }
    if (input.action !== 'save') invalidateContent(ctx.courseId, input.record);
    return json({ revision: saved.data });
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}

function invalidateContent(courseId: string, recordId: string) {
  // The revision has committed. A failed invalidation must not invite a duplicate write.
  try {
    revalidatePath('/courses/[courseId]/[section]', 'page');
    if (recordId === 'course') {
      revalidatePath('/courses');
      revalidatePath('/courses/category/[categoryId]', 'page');
    }
    if (courseId === 'react')
      for (const path of [
        '/home',
        '/lesson/[topicId]',
        '/study',
        '/practice',
        '/tests',
        '/courses/react',
      ])
        revalidatePath(path, 'page');
  } catch {
    console.warn('Content revision committed but cache invalidation failed.');
  }
}
