import type { TutorSource, TutorStrikeNotice } from './shared';

export function tutorJson(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function tutorError(error: string, status: number) {
  return tutorJson({ error }, status);
}

export function localReply(reply: string, source?: TutorSource) {
  return tutorJson({ mode: 'local', reply, source, usage: { totalTokens: 0 } });
}

export function warningReply(warning: TutorStrikeNotice, reply: string, moderation?: unknown) {
  const error = warning.kind === 'profanity' ? 'profanity_blocked' : 'tutor_blocked';
  return tutorJson(
    {
      error: warning.blocked ? error : undefined,
      mode: 'local',
      reply,
      warning,
      moderation,
      usage: { totalTokens: 0 },
    },
    warning.blocked ? 403 : 200,
  );
}
