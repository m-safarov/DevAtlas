import { CORE_INTERVIEW_QUESTIONS } from '@/content/interview-questions';
import { authenticatedUser } from '@/lib/account/require-user';
import { isPrivilegedUser } from '@/lib/account/roles';
import { courseAccessTier } from '@/lib/courses/access';
import { authorizeCourseContent } from '@/lib/courses/access-server';
import { gradeInterviewAnswer } from '@/lib/grading/interview-grader';
import { featurePlanAccess } from '@/lib/practice/plan-access';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';
import { getPublicSupabaseConfig } from '@/lib/supabase/config';
import { clarify, exactMaterial, moderateQuestion, offline, prepareQuestion, reviewedAnswer } from '@/lib/tutor/conversation';
import { onlineAnswer } from '@/lib/tutor/online';
import { selectTutorProvider } from '@/lib/tutor/provider';
import { tutorRequest, type TutorRequest } from '@/lib/tutor/request';
import { localReply, tutorError, tutorJson } from '@/lib/tutor/response';
import { getModerationStatus } from '@/lib/tutor/strikes';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Returns the signed-in learner's active moderation / strike status for live countdown UI. */
export async function GET(req: Request) {
  const user = await authenticatedUser(req);
  if (!user) {
    return tutorJson({
      signedIn: false,
      isPrivileged: false,
      moderation: null,
    });
  }
  if (isPrivilegedUser(user)) {
    return tutorJson({
      signedIn: true,
      isPrivileged: true,
      moderation: {
        offTopic: {
          kind: 'off_topic',
          strikes: 0,
          maxStrikes: 3,
          blocked: false,
          blockedUntil: null,
        },
        profanity: {
          kind: 'profanity',
          strikes: 0,
          maxStrikes: 5,
          blocked: false,
          blockedUntil: null,
        },
        blocked: false,
        blockReason: null,
        blockedUntil: null,
      },
    });
  }
  const moderation = await getModerationStatus(user.id);
  return tutorJson({ signedIn: true, isPrivileged: false, moderation });
}

async function courseDenial(request: Request, courseId: TutorRequest['courseId']) {
  if (courseAccessTier(courseId) === 'starter') return null;
  const access = await authorizeCourseContent(request, courseId);
  return access.allowed ? null : access.response;
}

// Official grading stays deterministic and consumes no provider tokens.
async function grade(request: Request, { courseId, questionId, userText }: TutorRequest) {
  const denial = await courseDenial(request, courseId);
  if (denial) return denial;
  if (courseId !== 'react')
    return tutorError('Интервью этого курса использует самооценку по исходному ответу.', 404);
  const question = CORE_INTERVIEW_QUESTIONS.find((item) => item.id === questionId);
  if (!question) return tutorError('Саволи интервью ёфт нашуд.', 404);
  return tutorJson({ mode: 'local', ...gradeInterviewAnswer(question, userText) });
}

async function answer(request: Request, input: TutorRequest) {
  // Grading is also used by free course assessments. Chat and code explanation belong to Pro/Ultra.
  if (input.action === 'grade_interview') return grade(request, input);
  const feature = input.channel === 'voice' ? 'voiceAssistant' : 'aiTutor';
  const access = await featurePlanAccess(request, feature);
  if (access.denial) return access.denial;
  const { userId, isPrivileged, isOwner } = access;
  if (!isPrivileged) {
    const denial = await courseDenial(request, input.courseId);
    if (denial) return denial;
  }
  if (input.action === 'explain_code' && !input.codeContext?.trim())
    return tutorError('Кодро барои шарҳ фиристед.', 400);

  const question = prepareQuestion(input, isPrivileged);
  if (!isPrivileged) {
    const moderation = await moderateQuestion(question, userId);
    if (moderation) return moderation;
  }
  if (question.needsSubject) {
    const source = input.questionId ? await exactMaterial(question) : null;
    return source ?? localReply(clarify[input.language]);
  }

  const enabled = process.env.AI_TUTOR_ENABLED === 'true';
  const provider = enabled ? selectTutorProvider(process.env, input.channel) : null;
  // Legacy lesson clients can request a reviewed reference with no provider charge.
  // A configured conversation goes straight to the model, even for a greeting or a known term.
  const conversation = input.interaction ? input.interaction === 'conversation' : Boolean(
    input.channel === 'voice' ? process.env.AI_VOICE_PRIMARY_KEY?.trim() : process.env.AI_CHAT_PRIMARY_KEY?.trim(),
  );
  if (!provider || !conversation) {
    const reference = await reviewedAnswer(question);
    if (reference) return reference;
    if (!enabled || input.interaction === 'reference') return localReply(offline[input.language]);
  }
  if (!getPublicSupabaseConfig())
    return tutorError('tutor_auth_unavailable', 503);
  if (!userId) return tutorError('authentication_required', 401);
  if (!provider) return tutorError('tutor_unconfigured', 503);
  return onlineAnswer(provider, question, { userId, isPrivileged, isOwner }, request.signal);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    return tutorError('invalid_request', error instanceof RequestBodyError ? error.status : 400);
  }
  const parsed = tutorRequest.safeParse(body);
  if (!parsed.success) return tutorError('invalid_request', 400);
  return answer(request, parsed.data);
}
