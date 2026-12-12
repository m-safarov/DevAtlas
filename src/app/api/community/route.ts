import { LOCALES } from '@/lib/locale';
import { z } from 'zod';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { communityResponse, requireMembership } from '@/lib/billing/community-server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  COMMUNITY_BUCKET,
  COMMUNITY_CODE_MAX,
  COMMUNITY_MEDIA_TYPES,
  COMMUNITY_TEXT_MAX,
  communityMediaProblem,
  isCommunityMediaType,
} from '@/lib/community/limits';
import { containsProfanity, profanityStrikeMessage } from '@/lib/tutor/profanity';
import { getModerationStatus, recordProfanityStrike } from '@/lib/tutor/strikes';

const uuid = z.string().uuid();
const mediaPath = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/);
const Input = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('message'),
      requestId: uuid.optional(),
      replyTo: uuid.optional(),
      text: z.string().trim().min(1).max(COMMUNITY_TEXT_MAX),
      language: z.enum(LOCALES).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('code'),
      requestId: uuid.optional(),
      replyTo: uuid.optional(),
      text: z.string().trim().min(1).max(COMMUNITY_CODE_MAX),
      language: z
        .string()
        .regex(/^[a-z0-9+#-]{1,20}$/)
        .optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('media'),
      requestId: uuid.optional(),
      replyTo: uuid.optional(),
      path: mediaPath,
      text: z.string().trim().max(COMMUNITY_TEXT_MAX).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('upload'),
      type: z.string().max(40),
      size: z.number().int(),
    })
    .strict(),
  z.object({ kind: z.literal('delete'), id: uuid }).strict(),
  z.object({
    kind: z.literal('edit'),
    id: uuid,
    text: z.string().trim().min(1).max(COMMUNITY_CODE_MAX),
    language: z.enum(LOCALES).optional(),
  }).strict(),
  z.object({
    kind: z.literal('report'),
    id: uuid,
    reason: z.enum(['spam', 'abuse', 'other']),
  }).strict(),
  z.object({ kind: z.literal('heartbeat') }).strict(),
  z.object({ kind: z.literal('leave') }).strict(),
]);

type Row = {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
  reply_to?: string | null;
  edited_at?: string | null;
  kind?: string;
  code_language?: string | null;
  attachment_path?: string | null;
  attachment_mime?: string | null;
};

/** The community migration (20261118000000) adds columns and RPCs; without it the chat waits. */
function setupMissing(error: { code?: string } | null) {
  return !!error && ['42703', 'PGRST204', 'PGRST202', '42883'].includes(error.code ?? '');
}
const setupRequired = () => communityResponse({ error: 'setup_required' }, 503);

export async function GET(request: Request) {
  const access = await requireMembership(request);
  if ('failure' in access) return access.failure;
  const params = new URL(request.url).searchParams;
  const before = params.get('before');
  const id = params.get('id');
  const cursor = before?.split('|');
  if ((id && !uuid.safeParse(id).success) ||
    (before && (cursor?.length !== 2 || !z.iso.datetime({ offset: true }).safeParse(cursor[0]).success ||
      !uuid.safeParse(cursor[1]).success))) {
    return communityResponse({ error: 'invalid_request' }, 400);
  }
  let query = access.client.from('react_mentor_chat_messages').select(
    'id,author_id,author_name,body,created_at,kind,code_language,attachment_path,attachment_mime,reply_to,edited_at',
  );
  if (id) query = query.eq('id', id);
  if (cursor && cursor.length === 2)
    query = query.or(`created_at.lt.${cursor[0]},and(created_at.eq.${cursor[0]},id.lt.${cursor[1]})`);
  const [messages, online, moderation] = await Promise.all([
    query.order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(id ? 1 : 61),
    access.client
      .from('react_mentor_chat_presence')
      .select('user_id', { count: 'exact', head: true })
      .gt('last_seen', new Date(Date.now() - 90_000).toISOString()),
    access.isPrivileged ? Promise.resolve(null) : getModerationStatus(access.user.id),
  ]);
  if (setupMissing(messages.error)) return setupRequired();
  if (messages.error || online.error)
    return communityResponse({ error: 'service_unavailable' }, 503);
  const fetched = (messages.data || []) as Row[];
  const rows = fetched.slice(0, 60).reverse();
  const older = fetched.length > 60 ? rows[0] : null;
  const paths = rows.flatMap((row) => (row.attachment_path ? [row.attachment_path] : []));
  const urls = new Map<string, string>();
  if (paths.length) {
    // Private bucket: each viewer gets short-lived signed links, never a public URL.
    const signed = await access.client.storage.from(COMMUNITY_BUCKET).createSignedUrls(paths, 3600);
    for (const item of signed.data || [])
      if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }
  return communityResponse({
    messages: rows.map((row) => ({
      id: row.id,
      author_id: row.author_id,
      author_name: row.author_name,
      body: row.body,
      created_at: row.created_at,
      reply_to: row.reply_to ?? null,
      edited_at: row.edited_at ?? null,
      kind: row.kind ?? 'text',
      code_language: row.code_language ?? null,
      media_type: row.attachment_mime ?? null,
      media_url: row.attachment_path ? (urls.get(row.attachment_path) ?? null) : null,
      mine: row.author_id === access.user.id,
    })),
    nextCursor: older ? older.created_at + '|' + older.id : null,
    online: online.count || 0,
    tier: access.tier,
    moderation: moderation?.profanity ?? null,
  });
}

function rpcFailure(error: { code?: string; message?: string }) {
  if (setupMissing(error)) return setupRequired();
  if (error.message && /moderation block active/i.test(error.message)) {
    return communityResponse({ error: 'profanity_blocked' }, 403);
  }
  const status =
    error.code === 'PT429'
      ? 429
      : error.code === '42501'
        ? 403
        : error.code === '22023'
          ? 400
          : error.code === 'P0002'
            ? 404
            : 503;
  const key = {
    429: 'rate_limited',
    403: 'membership_required',
    400: 'invalid_request',
    404: 'not_found',
    503: 'service_unavailable',
  }[status];
  return communityResponse({ error: key }, status);
}

export async function POST(request: Request) {
  const access = await requireMembership(request);
  if ('failure' in access) return access.failure;
  let body: unknown;
  try {
    body = await readBoundedJson(request, 20_000);
  } catch (error) {
    return communityResponse(
      { error: 'invalid_request' },
      error instanceof RequestBodyError ? error.status : 400,
    );
  }
  const parsed = Input.safeParse(body);
  if (!parsed.success) return communityResponse({ error: 'invalid_request' }, 400);
  const input = parsed.data;
  const { client, user, isPrivileged } = access;

  if ('replyTo' in input && input.replyTo && !input.requestId)
    return communityResponse({ error: 'invalid_request' }, 400);

  if (input.kind === 'report') {
    const result = await client.rpc('devatlas_report_chat', {
      p_message_id: input.id,
      p_reason: input.reason,
    });
    return result.error ? rpcFailure(result.error) : communityResponse({ ok: true });
  }

  if (input.kind === 'delete') {
    const admin = getSupabaseAdminClient();
    if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);
    const result = await client.rpc('react_mentor_delete_message', { message_id: input.id });
    if (result.error) return rpcFailure(result.error);
    const path = mediaPath.safeParse(result.data);
    if (path.success && path.data.startsWith(`${user.id}/`)) {
      const removed = await admin.storage.from(COMMUNITY_BUCKET).remove([path.data]);
      if (removed.error) console.error('community attachment cleanup failed');
    }
    return communityResponse({ ok: true });
  }

  if (input.kind === 'heartbeat' || input.kind === 'leave') {
    const result = await client.rpc('react_mentor_chat_heartbeat', {
      leaving: input.kind === 'leave',
    });
    return result.error ? rpcFailure(result.error) : communityResponse({ ok: true });
  }

  // Enforce 5-strike profanity moderation & active 3-day block on community posts/uploads.
  if (!isPrivileged) {
    const moderation = await getModerationStatus(user.id);
    if (moderation.profanity.blocked) {
      return communityResponse(
        {
          error: 'profanity_blocked',
          warning: moderation.profanity,
          message: profanityStrikeMessage(moderation.profanity, 'tg'),
        },
        403,
      );
    }
    const checkText =
      input.kind === 'message' || input.kind === 'code' || input.kind === 'edit'
        ? input.text
        : input.kind === 'media'
          ? (input.text ?? '')
          : '';
    if (checkText && containsProfanity(checkText)) {
      const strike = await recordProfanityStrike(user.id);
      const lang = (input.kind === 'message' || input.kind === 'edit') && input.language ? input.language : 'tg';
      return communityResponse(
        {
          error: strike.blocked ? 'profanity_blocked' : 'profanity_warning',
          warning: strike,
          message: profanityStrikeMessage(strike, lang),
        },
        strike.blocked ? 403 : 400,
      );
    }
  }

  if (input.kind === 'upload') {
    const problem = communityMediaProblem(input.type, input.size);
    if (problem)
      return communityResponse({ error: problem === 'type' ? 'invalid_type' : 'too_large' }, 400);
    if (!isCommunityMediaType(input.type)) return communityResponse({ error: 'invalid_type' }, 400);
    const admin = getSupabaseAdminClient();
    if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);
    const expired = await admin.rpc('devatlas_claim_expired_media', { author_uid: user.id });
    if (expired.error) return rpcFailure(expired.error);
    const drafts = z.array(z.object({ path: mediaPath })).max(8).safeParse(expired.data);
    if (!drafts.success) return communityResponse({ error: 'service_unavailable' }, 503);
    const paths = drafts.data.map((draft) => draft.path);
    if (paths.length) {
      const removed = await admin.storage.from(COMMUNITY_BUCKET).remove(paths);
      if (!removed.error) await admin.from('devatlas_media_drafts').delete().in('path', paths);
    }
    // The path is chosen here: the caller's own folder and a random name.
    const path = `${user.id}/${crypto.randomUUID()}.${COMMUNITY_MEDIA_TYPES[input.type].ext}`;
    const reserved = await admin.rpc('devatlas_reserve_media_draft', {
      author_uid: user.id,
      object_path: path,
    });
    if (reserved.error) return rpcFailure(reserved.error);
    const signed = await client.storage.from(COMMUNITY_BUCKET).createSignedUploadUrl(path);
    if (signed.error || !signed.data) return setupOrUnavailable(signed.error);
    return communityResponse({ path, token: signed.data.token }, 201);
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return communityResponse({ error: 'service_unavailable' }, 503);
  if (input.kind === 'edit') {
    const result = await admin.rpc('devatlas_edit_chat_own', {
      author_uid: user.id,
      message_id: input.id,
      new_body: input.text,
    });
    return result.error
      ? rpcFailure(result.error)
      : communityResponse({ ok: true, editedAt: result.data ?? null });
  }
  const postKind =
    input.kind === 'media'
      ? /\.(mp4|webm)$/.test(input.path) ? 'video' : 'image'
      : input.kind === 'message' ? 'text' : 'code';
  const payload = {
    author_uid: user.id,
    post_kind: postKind,
    post_body: input.text ?? '',
    post_code_language: input.kind === 'code' ? (input.language ?? null) : null,
    post_attachment_path: input.kind === 'media' ? input.path : null,
  };
  const result = input.replyTo
    ? await admin.rpc('devatlas_publish_chat_reply_once', {
        ...payload,
        request_uid: input.requestId,
        reply_to_id: input.replyTo,
      })
    : input.requestId
      ? await admin.rpc('devatlas_publish_chat_once', { ...payload, request_uid: input.requestId })
      : await admin.rpc('react_mentor_publish_post', payload);
  if (result.error) return rpcFailure(result.error);
  return communityResponse({ ok: true, id: result.data ?? null }, 201);
}

function setupOrUnavailable(error: { message?: string } | null) {
  // Storage answers "Bucket not found" until the migration has created the bucket.
  if (error?.message && /bucket not found/i.test(error.message)) return setupRequired();
  return communityResponse({ error: 'service_unavailable' }, 503);
}
