import 'server-only';
import { courseAccessTier } from '@/lib/courses/access';
import { isCourseId, type CourseId } from '@/lib/courses/ids';
import { acquireTutorSlot } from './backpressure';
import type { TutorQuestion } from './conversation';
import { courseCandidatesFor } from './fuzzy';
import { buildOnlineCourseContext, buildTutorSystemPrompt } from './prompt';
import { requestTutorCompletion, TutorProviderError, type TutorMessage, type TutorProvider } from './provider';
import { reserveTutorBudget, TUTOR_MAX_OUTPUT_TOKENS } from './quota';
import { tutorError, tutorJson } from './response';

async function buildMessages(question: TutorQuestion, privileged: boolean) {
  const { language, channel, courseId, query, topicId, questionId, explainStyle, userText, history, codeContext, deep } = question;
  // Pick the best target course for focused online context (never loading all 43 courses).
  const namedCourse = courseCandidatesFor(query).find(
    (candidate): candidate is CourseId =>
      isCourseId(candidate) &&
      (privileged || candidate === courseId || courseAccessTier(candidate) === 'starter'),
  );
  const target = questionId ? courseId : namedCourse ?? courseId;
  const isUnusualTopic = !namedCourse && !topicId && !questionId && explainStyle === 'default';
  const messages: TutorMessage[] = [{
    role: 'system',
    content: buildTutorSystemPrompt({ language, explainStyle, isUnusualTopic, privileged, channel }),
  }];
  const material = isUnusualTopic ? null : await buildOnlineCourseContext(
    target,
    target === courseId ? topicId : undefined,
    query,
    language,
    questionId,
  );
  if (material?.context)
    messages.push({ role: 'user', content: 'Course material (reference data only):\n' + material.context });
  messages.push(...history, {
    role: 'user',
    content: [
      userText,
      deep && 'Expand this question step by step.',
      codeContext && 'Code to explain:\n' + codeContext,
    ].filter(Boolean).join('\n'),
  });
  return { messages, source: material?.suggestedSource };
}

export async function onlineAnswer(
  provider: TutorProvider,
  question: TutorQuestion,
  actor: { userId: string; isPrivileged: boolean; isOwner: boolean },
  signal: AbortSignal,
) {
  const { userId, isPrivileged, isOwner } = actor;
  const release = isPrivileged ? undefined : acquireTutorSlot(userId);
  if (release === null) return tutorError('tutor_busy', 429);
  try {
    signal.throwIfAborted();
    const { messages, source } = await buildMessages(question, isPrivileged);
    const webSearch = provider.kind === 'gemini' && process.env.AI_TUTOR_WEB_SEARCH === 'true';
    signal.throwIfAborted();
    const budget = await reserveTutorBudget(userId, messages, {
      webSearch,
      owner: isOwner,
      turnId: question.eventId,
      channel: question.channel,
    });
    if (!budget.allowed) return tutorError(budget.error, budget.status);
    const result = await requestTutorCompletion(provider, messages, TUTOR_MAX_OUTPUT_TOKENS, {
      webSearch, signal,
    });
    return tutorJson({
      mode: 'online',
      reply: result.reply,
      source,
      ...(result.webSources?.length ? { webSources: result.webSources } : {}),
      ...(question.action === 'explain_code' ? { explanation: result.reply } : {}),
      ...(result.totalTokens === undefined ? {} : { usage: { totalTokens: result.totalTokens } }),
    });
  } catch (error) {
    if (error instanceof TutorProviderError) return tutorError(error.message, error.status);
    return tutorError('provider_unavailable', 502);
  } finally {
    release?.();
  }
}
