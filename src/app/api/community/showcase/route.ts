import { z } from 'zod';
import { requireMembership, communityResponse } from '@/lib/billing/community-server';
import { githubRepositoryUrl } from '@/lib/community/showcase';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { checkSubmissionLimit } from '@/lib/security/submission-limit';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { containsProfanity } from '@/lib/tutor/profanity';
import { getModerationStatus } from '@/lib/tutor/strikes';

const fields = 'id,author,title,summary,stack,url';
const Project = z.object({
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(240),
  stack: z.array(z.string().trim().min(1).max(32)).max(5),
  url: z.string().trim().max(240).optional(),
}).strict();
const unavailable = () => communityResponse({ error: 'service_unavailable' }, 503);

export async function GET(request: Request) {
  const access = await requireMembership(request);
  if ('failure' in access) return access.failure;
  const { data, error } = await access.client.from('devatlas_showcase_projects')
    .select(fields).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(30);
  return error ? unavailable() : communityResponse({ projects: data });
}

export async function POST(request: Request) {
  const access = await requireMembership(request);
  if ('failure' in access) return access.failure;
  let input: unknown;
  try {
    input = await readBoundedJson(request, 4096);
  } catch (error) {
    return communityResponse({ error: 'invalid_request' }, error instanceof RequestBodyError ? error.status : 400);
  }
  const item = Project.safeParse(input);
  if (!item.success) return communityResponse({ error: 'invalid_request' }, 400);
  const { title, summary, stack, url } = item.data;
  const repository = url ? githubRepositoryUrl(url) : null;
  if (url && !repository) return communityResponse({ error: 'invalid_repository' }, 400);
  const limited = await checkSubmissionLimit(request, 'showcase', access.user.id);
  if (limited) return limited;
  if (!access.isPrivileged) {
    const moderation = await getModerationStatus(access.user.id);
    if (moderation.profanity.blocked) return communityResponse({ error: 'profanity_blocked' }, 403);
    if ([title, summary, ...stack].some(containsProfanity)) return communityResponse({ error: 'invalid_request' }, 400);
  }
  const admin = getSupabaseAdminClient();
  if (!admin) return unavailable();
  const profile = await access.client.from('react_mentor_profiles').select('display_name')
    .eq('user_id', access.user.id).maybeSingle();
  if (profile.error) return unavailable();
  const author = profile.data?.display_name?.trim()?.slice(0, 80);
  if (!author) return communityResponse({ error: 'profile_required' }, 409);
  const { data, error } = await admin.from('devatlas_showcase_projects').insert({
    author_id: access.user.id, author, title, summary, stack, url: repository,
  }).select(fields).single();
  return error ? unavailable() : communityResponse({ project: data }, 201);
}
