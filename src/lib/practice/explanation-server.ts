import { readBoundedJson } from '@/lib/security/request';
import { tutorBudgetConfig } from '@/lib/tutor/quota';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { HtmlExplanationFocus, HtmlExplanationInput } from './explanation-copy';

const ENDPOINT = 'https://api.xingchiapi.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-6.1-sol';
const RESPONSE_LIMIT = 16_384;
const completionSchema = z.object({
  choices: z.array(z.object({
    finish_reason: z.literal('stop'),
    message: z.object({ content: z.string().max(80) }),
  })).length(1),
});
const selectionSchema = z.object({
  focus: z.enum(['location', 'example']),
}).strict();

export function practiceAiConfig(env: Record<string, string | undefined> = process.env) {
  if (typeof window !== 'undefined') throw new Error('Practice AI configuration is server-only.');
  if (env.PRACTICE_AI_ENABLED !== 'true' || env.PRACTICE_AI_COST_BOUND_CONFIRMED !== 'true') return null;
  const key = env.PRACTICE_AI_API_KEY?.trim();
  const model = env.PRACTICE_AI_MODEL?.trim() || DEFAULT_MODEL;
  const rawCost = env.PRACTICE_AI_MAX_MICROUSD_PER_REQUEST;
  const cost = rawCost && /^\d+$/.test(rawCost) ? Number(rawCost) : 0;
  const { global, user, requests } = tutorBudgetConfig(env);
  if (!key || !/^gpt-[a-z0-9.-]{1,80}$/.test(model) || !Number.isSafeInteger(cost) ||
      cost < 1 || cost > global || cost > user || !requests) return null;
  return { key, model, cost, global, user, requests };
}

type PracticeAiConfig = NonNullable<ReturnType<typeof practiceAiConfig>>;

/** Atomically reserve the shared app-wide/per-user AI budget before dispatch. */
export async function reservePracticeAi(
  admin: SupabaseClient,
  userId: string,
  config: PracticeAiConfig,
): Promise<'allowed' | 'limited' | 'unavailable'> {
  try {
    const { error } = await admin.rpc('react_mentor_reserve_ai_budget', {
      learner_id: userId,
      reservation_microusd: config.cost,
      global_limit_microusd: config.global,
      user_limit_microusd: config.user,
      user_request_limit: config.requests,
    }).abortSignal(AbortSignal.timeout(3000));
    if (!error) return 'allowed';
    return error.code === 'PT429' ? 'limited' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

// Treat the proxy as untrusted: it may choose a curated explanation style,
// but cannot supply learner-visible text, change a grade, or echo a secret.
export async function selectExplanationFocus(
  config: PracticeAiConfig,
  { checkId, locale }: HtmlExplanationInput,
): Promise<HtmlExplanationFocus | null> {
  if (typeof window !== 'undefined') throw new Error('Practice AI provider is server-only.');
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.model,
        max_completion_tokens: 160,
        messages: [
          { role: 'system', content: 'A beginner saw a failed public HTML rubric item. Choose the most useful follow-up hint: where the relevant HTML belongs (location) or a short example (example). Return only JSON with one field, focus: either "location" or "example". Do not grade.' },
          { role: 'user', content: JSON.stringify({ rubric: checkId, locale }) },
        ],
      }),
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return null;
    }
    const parsed = completionSchema.safeParse(await readBoundedJson(response, RESPONSE_LIMIT));
    if (!parsed.success) return null;
    const selection = selectionSchema.safeParse(JSON.parse(parsed.data.choices[0]!.message.content));
    return selection.success ? selection.data.focus : null;
  } catch {
    return null;
  }
}
