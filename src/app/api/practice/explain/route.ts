import { LOCALES } from '@/lib/locale';
import { z } from 'zod';
import { HTML_CHECK_IDS } from '@/lib/grading/html-grader';
import { featurePlanAccess } from '@/lib/practice/plan-access';
import { practiceFailure, practiceResponse } from '@/lib/practice/server';
import {
  practiceAiConfig, reservePracticeAi, selectExplanationFocus,
} from '@/lib/practice/explanation-server';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

const schema = z.object({
  checkId: z.enum(HTML_CHECK_IDS),
  locale: z.enum(LOCALES),
}).strict();

const unavailable = () => practiceFailure('practice_ai_unavailable', 503);

/** Optional guidance for public HTML Day 1 checks; this route never sees source or grades. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site')
    return practiceFailure('invalid_origin', 403);

  const config = practiceAiConfig();
  if (!config) return unavailable();

  let input: unknown;
  try {
    input = await readBoundedJson(request, 512);
  } catch (error) {
    return practiceFailure('invalid_request', error instanceof RequestBodyError ? error.status : 400);
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return practiceFailure('invalid_request', 400);

  const access = await featurePlanAccess(request, 'aiTutor');
  if (access.denial) return access.denial;
  if (!access.userId) return practiceFailure('authentication_required', 401);

  const admin = getSupabaseAdminClient();
  if (!admin) return unavailable();
  const reservation = await reservePracticeAi(admin, access.userId, config);
  if (reservation === 'limited') return practiceFailure('practice_ai_rate_limited', 429);
  if (reservation !== 'allowed') return unavailable();

  const focus = await selectExplanationFocus(config, parsed.data);
  return focus ? practiceResponse({ focus }) : unavailable();
}
