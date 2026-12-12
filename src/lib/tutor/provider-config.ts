import 'server-only';

type Env = Record<string, string | undefined>;
export interface ProviderSlot {
  kind: 'gemini' | 'gateway';
  key: string;
  model: string;
  quotaGroup?: string;
}
export type TutorProvider = ProviderSlot & { secondary?: ProviderSlot };

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const FALLBACK_GEMINI_MODEL = 'gemini-3.6-flash';
export const VOICE_LIVE_MODEL = 'gemini-4-live';
const VOICE_TTS_MODEL = 'gemini-3.8-flash-tts';

function serverEnvironment(): Env {
  if (typeof window !== 'undefined') throw new Error('Tutor credentials are server-only.');
  return process.env;
}

function credential(value?: string) {
  const key = value?.trim();
  return key && /^[\x21-\x7e]{1,4096}$/.test(key) ? key : undefined;
}

function gemini(
  value: string | undefined,
  model: string,
  group?: string,
): ProviderSlot | undefined {
  const key = credential(value);
  if (!key || !/^gemini-[a-z0-9][a-z0-9.-]{0,90}$/.test(model)) return;
  const quotaGroup = group?.trim();
  return { kind: 'gemini', model, key, ...(quotaGroup && { quotaGroup }) };
}

function pair(primary?: ProviderSlot, secondary?: ProviderSlot): TutorProvider | null {
  if (!primary) return secondary ?? null;
  return secondary && secondary.key !== primary.key ? { ...primary, secondary } : primary;
}

function voiceSlots(env: Env, transcriptModel?: string): TutorProvider | null {
  if (!env.AI_VOICE_PRIMARY_KEY?.trim() && !env.AI_VOICE_SECONDARY_KEY?.trim())
    return gemini(env.GEMINI_VOICE_API_KEY, transcriptModel ?? VOICE_TTS_MODEL) ?? null;
  const model = transcriptModel ?? VOICE_LIVE_MODEL;
  const primary = gemini(env.AI_VOICE_PRIMARY_KEY, model, env.AI_VOICE_PRIMARY_QUOTA_GROUP);
  if (env.AI_VOICE_PRIMARY_KEY?.trim() && !primary) return null;
  return pair(
    primary,
    gemini(env.AI_VOICE_SECONDARY_KEY, model, env.AI_VOICE_SECONDARY_QUOTA_GROUP),
  );
}

/** Audio and spoken transcripts share dedicated credentials, never the chat keys. */
export function selectVoiceProvider(env: Env = serverEnvironment()): TutorProvider | null {
  return voiceSlots(env);
}

export function selectTutorProvider(
  env: Env = serverEnvironment(),
  channel: 'chat' | 'voice' = 'chat',
): TutorProvider | null {
  const model = env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  if (channel === 'voice') return voiceSlots(env, model);

  const legacy = env.AI_TUTOR_PROVIDER?.trim();
  const kind = env.AI_CHAT_PRIMARY_PROVIDER?.trim() || legacy;
  if (legacy && kind !== legacy) return null;
  const secondary = gemini(env.AI_CHAT_SECONDARY_KEY, model, env.AI_CHAT_SECONDARY_QUOTA_GROUP);
  const primaryKey = credential(env.AI_CHAT_PRIMARY_KEY);
  const primaryModel = env.AI_CHAT_PRIMARY_MODEL?.trim();

  // A missing or malformed named primary cannot silently change who receives a conversation.
  if (kind === 'bansos') {
    if (!primaryKey || !primaryModel || !/^[A-Za-z0-9][A-Za-z0-9._-]{1,99}$/.test(primaryModel))
      return null;
    return pair({ kind: 'gateway', model: primaryModel, key: primaryKey }, secondary);
  }
  if (kind && kind !== 'gemini') return null;
  if (env.AI_CHAT_PRIMARY_KEY?.trim() && (!kind || !primaryKey)) return null;
  const primary = gemini(
    primaryKey || env.GEMINI_API_KEY,
    primaryModel || model,
    env.AI_CHAT_PRIMARY_QUOTA_GROUP,
  );
  if ((primaryKey || env.GEMINI_API_KEY?.trim()) && !primary) return null;
  return pair(primary, secondary);
}
