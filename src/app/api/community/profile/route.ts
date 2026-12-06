import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import { communityResponse } from '@/lib/billing/community-server';
import { serverMembership } from '@/lib/billing/entitlements';
import { validBirthDate } from '@/lib/community/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';

const table = 'devatlas_community_profile_settings';
const defaults = { bio: '', show_bio: false, show_avatar: false, birth_date: null };
const privateFields = 'bio,show_bio,show_avatar,birth_date';
const input = z.object({
  bio: z.string().trim().max(280),
  show_bio: z.boolean(),
  show_avatar: z.boolean(),
  birth_date: z.string().length(10).nullable(),
}).strict();
const unavailable = () => communityResponse({ error: 'service_unavailable' }, 503);
const unauthorized = () => communityResponse({ error: 'authentication_required' }, 401);

export async function GET(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return unauthorized();
  const id = new URL(request.url).searchParams.get('id');
  if (id === null) {
    const client = getSupabaseServerClient(request.headers.get('authorization') || undefined);
    if (!client) return unavailable();
    const profile = await client.from(table).select(privateFields).eq('user_id', user.id).maybeSingle();
    return profile.error ? unavailable() : communityResponse({ settings: profile.data ?? defaults });
  }
  if (!z.uuid().safeParse(id).success) return communityResponse({ error: 'invalid_request' }, 400);
  const admin = getSupabaseAdminClient();
  if (!admin) return unavailable();
  const [result, settings] = await Promise.all([
    admin.from('react_mentor_profiles').select('display_name,avatar_path').eq('user_id', id).maybeSingle(),
    admin.from(table).select('bio,show_bio,show_avatar').eq('user_id', id).maybeSingle(),
  ]);
  if (result.error || settings.error) return unavailable();
  if (!result.data) return communityResponse({ error: 'not_found' }, 404);
  const profile = result.data;
  const options = settings.data ?? defaults;
  const path = options.show_avatar && profile.avatar_path?.startsWith(id + '/') ? profile.avatar_path : null;
  const [membership, avatar] = await Promise.all([
    serverMembership(admin, id),
    path ? admin.storage.from('react-mentor-avatars').createSignedUrl(path, 300) : null,
  ]);
  return communityResponse({
    profile: {
      name: profile.display_name,
      bio: options.show_bio ? options.bio : null,
      avatar: avatar?.data?.signedUrl ?? null,
      badge: membership.available && membership.tier !== 'starter'
        ? membership.tier === 'pro' ? 'Pro' : 'Ultra'
        : null,
    },
  });
}

export async function PUT(request: Request) {
  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return unauthorized();
  let value: unknown;
  try {
    value = await readBoundedJson(request, 2048);
  } catch (error) {
    return communityResponse({ error: 'invalid_request' }, error instanceof RequestBodyError ? error.status : 400);
  }
  const parsed = input.safeParse(value);
  if (!parsed.success) return communityResponse({ error: 'invalid_request' }, 400);
  const admin = getSupabaseAdminClient();
  if (!admin) return unavailable();
  const maximumAge = Number(process.env.DEVATLAS_PROFILE_MAX_AGE);
  const date = parsed.data.birth_date;
  if (date && !validBirthDate(date, new Date(), Number.isInteger(maximumAge) && maximumAge > 0 ? maximumAge : undefined))
    return communityResponse({ error: 'invalid_birth_date' }, 400);
  const updated = await admin.from(table).upsert({ user_id: user.id, ...parsed.data }).select(privateFields).single();
  return updated.error ? unavailable() : communityResponse({ settings: updated.data });
}
