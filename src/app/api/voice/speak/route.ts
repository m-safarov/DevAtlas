import { z } from 'zod';
import { DEFAULT_CONTENT_LOCALE, LOCALES } from '@/lib/locale';
import { featurePlanAccess } from '@/lib/practice/plan-access';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { selectVoiceProvider, TutorProviderError } from '@/lib/tutor/provider';
import { reserveVoiceBudget } from '@/lib/tutor/quota';
import { tutorError } from '@/lib/tutor/response';
import { getModerationStatus } from '@/lib/tutor/strikes';
import { synthesizeSpeech } from '@/lib/tutor/voice-provider';

export const runtime = 'nodejs';
export const maxDuration = 35;

const BodySchema = z.object({
  eventId: z.uuid().optional(),
  text: z.string().trim().min(1).max(700),
  language: z.enum(LOCALES).default(DEFAULT_CONTENT_LOCALE),
});

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_#<>~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 560);
}

export async function POST(req: Request) {
  const access = await featurePlanAccess(req, 'voiceAssistant');
  if (access.denial) return access.denial;
  if (!access.userId) return tutorError('authentication_required', 401);
  const provider = selectVoiceProvider();
  if (!provider) return tutorError('voice_unavailable', 503);

  let body: unknown;
  try {
    body = await readBoundedJson(req, 4096);
  } catch (cause) {
    return tutorError('invalid_request', cause instanceof RequestBodyError ? cause.status : 400);
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return tutorError('invalid_request', 400);
  const { eventId, language, text } = parsed.data;
  const cleaned = cleanSpeechText(text);
  if (!cleaned) return tutorError('invalid_request', 400);
  if (!access.isPrivileged && (await getModerationStatus(access.userId)).blocked)
    return tutorError('tutor_blocked', 403);
  if (req.signal.aborted) return tutorError('provider_timeout', 408);

  const budget = eventId || access.isOwner
    ? await reserveVoiceBudget(access.userId, {
        owner: access.isOwner,
        speech: true,
        turnId: eventId,
      })
    : await reserveVoiceBudget(access.userId);
  if (!budget.allowed) return tutorError(budget.error, budget.status);

  try {
    const wav = await synthesizeSpeech(provider, cleaned, language, req.signal);
    return new Response(new Uint8Array(wav), {
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': String(wav.length),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof TutorProviderError) return tutorError(error.message, error.status);
    return tutorError('voice_unavailable', 502);
  }
}
