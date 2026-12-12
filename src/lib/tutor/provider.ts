import 'server-only';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { readBoundedJson } from '@/lib/security/request';
import { FALLBACK_GEMINI_MODEL, type ProviderSlot, type TutorProvider } from './provider-config';
import type { TutorWebSource } from './shared';

export {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
  VOICE_LIVE_MODEL,
  selectTutorProvider,
  selectVoiceProvider,
  type TutorProvider,
} from './provider-config';

// Server-only Gemini API adapter. Never send the API key to the browser.
export interface TutorMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

type TutorCompletion = { reply: string; totalTokens?: number; webSources?: TutorWebSource[] };
type ProviderFailure = 'quota' | 'credentials' | 'model' | 'timeout' | 'unavailable';

export class TutorProviderError extends Error {
  constructor(
    readonly status: 429 | 502,
    readonly reason: ProviderFailure,
    readonly retryAfterMs = 0,
    readonly safeToFailOver = false,
  ) {
    super('provider_' + reason);
  }
}

export function providerFailure(status: number, retryAfter?: string | null) {
  const reasons: Partial<Record<number, ProviderFailure>> = {
    401: 'credentials',
    403: 'credentials',
    404: 'model',
    408: 'timeout',
    429: 'quota',
    504: 'timeout',
  };
  const wait = !retryAfter
    ? 0
    : /^\d+$/.test(retryAfter)
      ? Number(retryAfter) * 1000
      : Math.max(0, Date.parse(retryAfter) - Date.now());
  return new TutorProviderError(
    status === 429 ? 429 : 502,
    reasons[status] ?? 'unavailable',
    Number.isFinite(wait) ? wait : 0,
    Number.isFinite(wait) && [429, 502, 503].includes(status),
  );
}

function independentSlots(first: ProviderSlot, second: ProviderSlot) {
  return (
    first.key !== second.key &&
    (first.kind !== second.kind ||
      Boolean(first.quotaGroup && second.quotaGroup && first.quotaGroup !== second.quotaGroup))
  );
}

export async function withProviderFailover<T>(
  primary: ProviderSlot,
  secondary: ProviderSlot | undefined,
  call: (slot: ProviderSlot) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  signal?.throwIfAborted();
  try {
    return await call(primary);
  } catch (error) {
    if (
      !(error instanceof TutorProviderError) ||
      !error.safeToFailOver ||
      error.retryAfterMs > 3000 ||
      !secondary ||
      !independentSlots(primary, secondary)
    )
      throw error;
    if (error.retryAfterMs) await delay(error.retryAfterMs, undefined, { signal });
    signal?.throwIfAborted();
    return call(secondary);
  }
}

function extractSafeWebSources(groundingMetadata: unknown): TutorWebSource[] {
  if (!groundingMetadata || typeof groundingMetadata !== 'object') return [];
  const chunks = (groundingMetadata as { groundingChunks?: unknown }).groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const out: TutorWebSource[] = [];
  const seen = new Set<string>();
  for (const chunk of chunks) {
    if (!chunk || typeof chunk !== 'object') continue;
    const web = (chunk as { web?: { uri?: unknown; title?: unknown } }).web;
    if (!web || typeof web.uri !== 'string') continue;
    try {
      const parsed = new URL(web.uri);
      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        parsed.port ||
        web.uri.length > 2048
      )
        continue;
      const url = parsed.toString();
      if (seen.has(url)) continue;
      seen.add(url);
      const title =
        typeof web.title === 'string' && web.title.trim()
          ? web.title.trim().slice(0, 120)
          : parsed.hostname;
      out.push({ title, url });
      if (out.length >= 3) break;
    } catch {
      continue;
    }
  }
  return out;
}

const gatewayResponse = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string() }),
        finish_reason: z.literal('stop').optional(),
      }),
    )
    .min(1),
  usage: z.object({ total_tokens: z.unknown().optional() }).nullish(),
});
const geminiResponse = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(
            z.object({ text: z.string().optional(), thought: z.boolean().optional() }),
          ),
        }),
        finishReason: z.literal('STOP').optional(),
        groundingMetadata: z.unknown().optional(),
      }),
    )
    .min(1),
  usageMetadata: z.object({ totalTokenCount: z.unknown().optional() }).nullish(),
});

function completion(text: string, usage: unknown, sources?: TutorWebSource[]): TutorCompletion {
  const reply = text.trim();
  if (!reply || text.length > 20_000) throw new TutorProviderError(502, 'unavailable');
  const result: TutorCompletion = { reply };
  if (typeof usage === 'number' && Number.isSafeInteger(usage) && usage >= 0)
    result.totalTokens = usage;
  if (sources?.length) result.webSources = sources;
  return result;
}

function parseCompletion(kind: ProviderSlot['kind'], data: unknown): TutorCompletion {
  if (kind === 'gateway') {
    const { choices, usage } = gatewayResponse.parse(data);
    return completion(choices[0].message.content, usage?.total_tokens);
  }
  const { candidates, usageMetadata } = geminiResponse.parse(data);
  const { content, groundingMetadata } = candidates[0];
  const text = content.parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('');
  return completion(text, usageMetadata?.totalTokenCount, extractSafeWebSources(groundingMetadata));
}

function geminiPayload(
  model: string,
  messages: TutorMessage[],
  maxOutputTokens: number,
  webSearch: boolean,
) {
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');
  const generationConfig: Record<string, unknown> = { maxOutputTokens, temperature: 0.4 };
  if (model === FALLBACK_GEMINI_MODEL)
    generationConfig.thinkingConfig = { thinkingLevel: 'MINIMAL' };
  if (model === 'gemini-2.5-flash' || model === 'gemini-3.5-flash')
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  return {
    ...(system && { systemInstruction: { parts: [{ text: system }] } }),
    contents: messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
    generationConfig,
    ...(webSearch && { tools: [{ google_search: {} }] }),
  };
}

interface CompletionRequest {
  messages: TutorMessage[];
  maxOutputTokens: number;
  signal: AbortSignal;
}

async function dispatch(slot: ProviderSlot, request: CompletionRequest, webSearch: boolean) {
  const { messages, maxOutputTokens, signal } = request;
  signal.throwIfAborted();
  const gateway = slot.kind === 'gateway';
  const url = gateway
    ? 'https://bansos.gratis/v1/chat/completions'
    : 'https://generativelanguage.googleapis.com/v1beta/models/' + slot.model + ':generateContent';
  const body = gateway
    ? { model: slot.model, messages, max_tokens: maxOutputTokens, temperature: 0.4 }
    : geminiPayload(slot.model, messages, maxOutputTokens, webSearch);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(gateway ? { Authorization: 'Bearer ' + slot.key } : { 'x-goog-api-key': slot.key }),
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal,
    cache: 'no-store',
  });
  if (!response.ok) await response.body?.cancel().catch(() => undefined);
  return response;
}

export async function requestTutorCompletion(
  provider: TutorProvider,
  messages: TutorMessage[],
  maxOutputTokens: number,
  options: { webSearch?: boolean; signal?: AbortSignal } = {},
): Promise<TutorCompletion> {
  if (typeof window !== 'undefined') throw new Error('Tutor requests are server-only.');
  const timeout = AbortSignal.timeout(35_000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const request = { messages, maxOutputTokens, signal };
  try {
    const result = await withProviderFailover(
      provider,
      provider.secondary,
      async (slot) => {
        // One reservation covers one grounding attempt and at most two plain requests.
        const search = slot === provider && slot.kind === 'gemini' && !!options.webSearch;
        let response = await dispatch(slot, request, search);
        // Free-tier keys may return 429/400 for google_search grounding while normal generation works.
        if (search && [400, 429].includes(response.status) && !response.headers.has('Retry-After'))
          response = await dispatch(slot, request, false);
        // Temporary high demand (503) or retired model (404): fall back once to secondary Gemini model.
        if (
          slot.kind === 'gemini' &&
          !provider.secondary &&
          slot.model !== FALLBACK_GEMINI_MODEL &&
          [404, 503].includes(response.status) &&
          !response.headers.has('Retry-After')
        )
          response = await dispatch({ ...slot, model: FALLBACK_GEMINI_MODEL }, request, false);
        if (!response.ok)
          throw providerFailure(response.status, response.headers.get('Retry-After'));
        return parseCompletion(slot.kind, await readBoundedJson(response, 256_000));
      },
      signal,
    );
    signal.throwIfAborted();
    const exposed = JSON.stringify(result);
    if ([provider.key, provider.secondary?.key].some((key) => key && exposed.includes(key)))
      throw new TutorProviderError(502, 'unavailable');
    return result;
  } catch (error) {
    if (error instanceof TutorProviderError) throw error;
    // A timeout or a malformed response does not prove that no billable work ran.
    throw new TutorProviderError(
      502,
      signal.aborted || (error instanceof Error && error.name === 'TimeoutError')
        ? 'timeout'
        : 'unavailable',
    );
  }
}
