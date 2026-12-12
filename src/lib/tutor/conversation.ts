import { glossaryAnswer } from './glossary';
import { localReference } from './local-answer';
import { containsProfanity, profanityStrikeMessage } from './profanity';
import type { TutorRequest } from './request';
import { localReply, tutorError, warningReply } from './response';
import { tutorScope } from './scope';
import { detectExplainStyle, isClarification, isDeepFollowUp, wantsDeepExplanation } from './shared';
import { smalltalkKind, smalltalkLanguage, smalltalkReply } from './smalltalk';
import { getModerationStatus, recordProfanityStrike, recordTutorStrike, tutorStrikeMessage } from './strikes';

export function prepareQuestion(input: TutorRequest, privileged: boolean) {
  const { userText, history, style, codeContext } = input;
  const explainStyle = style && style !== 'default' ? style : detectExplainStyle(userText);
  const previous = history.findLast(
    ({ role, content }) => role === 'user' && !isDeepFollowUp(content) && !isClarification(content),
  )?.content;
  const previousQuestion =
    previous && (privileged || tutorScope(previous) === 'allowed') ? previous : undefined;
  const followUp = isDeepFollowUp(userText) || isClarification(userText);
  return {
    ...input,
    query: followUp && previousQuestion ? previousQuestion : userText,
    needsSubject: followUp && !previousQuestion && !codeContext?.trim(),
    deep: input.isDeep || wantsDeepExplanation(userText),
    scope: tutorScope(userText, previousQuestion, codeContext),
    explainStyle,
  };
}

export type TutorQuestion = ReturnType<typeof prepareQuestion>;

// Enforce active 3-day block (profanity or off-topic) across BOTH chat and voice.
// Verified owner/admin accounts bypass moderation limits.
export async function moderateQuestion(question: TutorQuestion, userId: string | null) {
  const { language, userText, codeContext } = question;
  if (userId) {
    const status = await getModerationStatus(userId);
    if (status.blocked) {
      const notice = status.blockReason === 'profanity' ? status.profanity : status.offTopic;
      return warningReply(notice, tutorStrikeMessage(notice, language), status);
    }
  }

  // Profanity / insult check (5 warnings -> 3-day block across AI Tutor, Voice & Community).
  if (containsProfanity(userText) || (codeContext && containsProfanity(codeContext))) {
    const strike = await recordProfanityStrike(userId);
    return warningReply(strike, profanityStrikeMessage(strike, language));
  }

  // Enforce strict DevAtlas course-only scope + 3-strike / 3-day block for non-privileged learners.
  if (question.scope !== 'outside' || question.needsSubject) return null;
  if (question.action === 'ask' && question.questionId && isReferenceRequest(userText)) {
    const material = await exactMaterial(question);
    if (material) return material;
  }
  const strike = await recordTutorStrike(userId);
  return warningReply(strike, tutorStrikeMessage(strike, language));
}

function isReferenceRequest(text: string) {
  return isDeepFollowUp(text) ||
    /^(?:explain|show|describe|review)\s+(?:(?:the|this|my|private|current)\s+){0,2}(?:lesson|question|exercise|topic|material)[.!?\s]*$/iu.test(text);
}

export async function exactMaterial({ courseId, query, questionId, deep, language }: TutorQuestion) {
  try {
    const found = await localReference(courseId, query, { questionId, deep, language });
    if (!found || (questionId && found.source.questionId !== questionId)) return null;
    return localReply(found.reply, found.source);
  } catch {
    return tutorError('course_unavailable', 503);
  }
}

/** Reviewed study material stays available for reference requests and offline lessons. */
export async function reviewedAnswer(question: TutorQuestion) {
  const { action, userText, questionId, query, deep, language, explainStyle, codeContext } = question;
  if (action !== 'ask' || explainStyle !== 'default' || codeContext?.trim()) return null;
  // Everyday messages and definitions do not require a model call and never issue strikes.
  const talk = smalltalkKind(userText);
  if (talk) return localReply(smalltalkReply(talk, smalltalkLanguage(userText, language), userText));
  if (!questionId) {
    const definition = glossaryAnswer(query, language, { deep });
    if (definition) return localReply(definition.reply, definition.source);
  }
  return exactMaterial(question);
}

export const clarify = {
  tg: 'Кадом саволро чуқур фаҳмонем? Савол ё мавзӯъро нависед.',
  ru: 'Какой вопрос разобрать подробнее? Напишите вопрос или тему.',
  en: 'Which question should we explore? Write a question or topic.',
};

export const offline = {
  tg: 'Ҷавоби мувофиқ ба ин савол дар маводи лоиҳа ёфт нашуд. Барои саволҳои нав AI-и онлайн бояд фаъол бошад.',
  ru: 'В материалах курса не найден подходящий ответ. Онлайн-AI сейчас не включён. Попробуйте название изучаемой темы или откройте объяснение урока.',
  en: 'No matching answer was found in the course materials. Online AI is not enabled. Try the topic name or open the lesson explanation.',
};
