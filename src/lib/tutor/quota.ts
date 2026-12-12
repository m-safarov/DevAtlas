import { getSupabaseAdminClient } from '@/lib/supabase/admin';
export const TUTOR_MAX_OUTPUT_TOKENS = 640;
type Env = Record<string, string | undefined>;
const integer = (value: string | undefined, max: number) => {
  if (!value || !/^\d+$/.test(value)) return 0;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= max ? parsed : 0;
};
export function tutorBudgetConfig(env: Env = process.env) {
  return {
    global: integer(env.AI_DAILY_BUDGET_MICROUSD, 1e12),
    user: integer(env.AI_USER_DAILY_BUDGET_MICROUSD, 1e12),
    requests: integer(env.AI_USER_DAILY_REQUEST_LIMIT, 10000),
    rate: integer(env.AI_MAX_MICROUSD_PER_TOKEN, 1e6),
    bounded: env.AI_PROVIDER_USAGE_BOUND_CONFIRMED === 'true',
  };
}

const searchCeiling = (env: Env) => integer(env.AI_TUTOR_SEARCH_MAX_MICROUSD, 1e12);
const speechCeiling = (env: Env) => integer(env.AI_VOICE_MAX_MICROUSD_PER_REQUEST, 1e12);

/** Local settings for a learner. Remaining balance and the global cap are checked by the RPC. */
export function hasTutorBudget(env: Env, options: { webSearch: boolean; speech: boolean }) {
  const { global, user, requests, rate, bounded } = tutorBudgetConfig(env);
  return Boolean(
    global && user && requests && rate && bounded &&
    (!options.webSearch || searchCeiling(env)) &&
    (!options.speech || speechCeiling(env)),
  );
}

export type TutorBudgetResult =
  | { allowed: true }
  | {
      allowed: false;
      status: 429 | 503;
      error: 'ai_budget_not_configured' | 'ai_budget_unavailable' | 'ai_budget_exhausted';
    };
type Turn = { owner?: boolean; turnId?: string; channel?: 'chat' | 'voice' | 'speech' };

export async function reserveTutorBudget(
  userId: string,
  messages: { role: string; content: string }[],
  { webSearch = false, ...turn }: Turn & { webSearch?: boolean } = {},
): Promise<TutorBudgetResult> {
  const config = tutorBudgetConfig();
  if (!config.bounded || !config.rate)
    return { allowed: false, status: 503, error: 'ai_budget_not_configured' };
  // One UTF-8 byte per input token is a deliberately conservative upper bound
  // for the configured byte-token model, plus generous message framing. The
  // provider must enforce max_tokens across ALL billable output/reasoning.
  const tokens =
    Buffer.byteLength(JSON.stringify(messages), 'utf8') +
    messages.length * 64 +
    TUTOR_MAX_OUTPUT_TOKENS;
  const searchCost = webSearch ? searchCeiling(process.env) : 0;
  if (webSearch && !searchCost)
    return { allowed: false, status: 503, error: 'ai_budget_not_configured' };
  // One normal retry, plus a grounding-to-plain retry when grounding is enabled.
  const cost = tokens * config.rate * (webSearch ? 3 : 2) + searchCost;
  return reserveAiCost(userId, cost, config, turn);
}

export async function reserveVoiceBudget(
  userId: string,
  { speech = false, ...turn }: Turn & { speech?: boolean } = {},
): Promise<TutorBudgetResult> {
  const cost = speechCeiling(process.env);
  return reserveAiCost(userId, cost, tutorBudgetConfig(), { ...turn, channel: speech ? 'speech' : 'voice' });
}

async function reserveAiCost(
  userId: string,
  cost: number,
  config: ReturnType<typeof tutorBudgetConfig>,
  { owner, turnId, channel = 'chat' }: Turn,
): Promise<TutorBudgetResult> {
  if (!config.global || (!owner && (!config.user || !config.requests)) || !Number.isSafeInteger(cost) || cost <= 0)
    return { allowed: false, status: 503, error: 'ai_budget_not_configured' };
  const admin = getSupabaseAdminClient();
  if (!admin) return { allowed: false, status: 503, error: 'ai_budget_unavailable' };
  try {
    const limits = {
      learner_id: userId,
      reservation_microusd: cost,
      global_limit_microusd: config.global,
      user_limit_microusd: config.user || config.global,
      user_request_limit: config.requests || 1,
    };
    const useTurn = Boolean(turnId || owner);
    let result = useTurn
      ? await admin.rpc('devatlas_reserve_ai_turn', {
          ...limits, turn_id: turnId ?? crypto.randomUUID(), turn_channel: channel,
        })
      : await admin.rpc('react_mentor_reserve_ai_budget', limits);
    // An older installation has no turn RPC. Never retry a rejection or an uncertain write.
    if (useTurn && result.error?.code === 'PGRST202' && config.user && config.requests)
      result = await admin.rpc('react_mentor_reserve_ai_budget', limits);
    if (result.error)
      return result.error.code === 'PT429'
        ? { allowed: false, status: 429, error: 'ai_budget_exhausted' }
        : { allowed: false, status: 503, error: 'ai_budget_unavailable' };
    return { allowed: true };
  } catch {
    return { allowed: false, status: 503, error: 'ai_budget_unavailable' };
  }
}
