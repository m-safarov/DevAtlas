import { agentMaterialLink, type AgentLink, type AgentReply } from '@/lib/agent/agent-reply';
import { LEARNING_UI_COPY, tutorErrorKey, type TutorErrorKey } from '@/lib/learning-ui-copy';
import type { InterfaceLocale } from '@/lib/locale';
import {
  detectExplainStyle,
  isClarification,
  isDeepFollowUp,
  isStyleFollowUp,
  type TutorExplainStyle,
  type TutorSource,
  type TutorStrikeNotice,
  type TutorWebSource,
} from '@/lib/tutor/shared';
import { accountHeaders } from '@/lib/supabase/session';

const TUTOR_TIMEOUT_MS = 50_000;
const HISTORY_MESSAGES = 4;
const HISTORY_CHARACTERS = 600;

export interface SpokenTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** Keep the original subject across brief follow-ups, even after it leaves the four-turn window. */
export function tutorPrompt(
  text: string,
  subject?: string,
  deep = false,
  style: TutorExplainStyle = 'default',
) {
  const isDeep = deep || isDeepFollowUp(text);
  const styled = isStyleFollowUp(text);
  const repeat = isDeep || style !== 'default' || styled;
  return {
    query: repeat && subject ? subject : text,
    followUp: repeat || isClarification(text),
    isDeep,
    style: style !== 'default' ? style : styled ? detectExplainStyle(text) : undefined,
  };
}

export type TutorReply = AgentReply & {
  warning?: TutorStrikeNotice;
  source?: TutorSource;
  webSources?: TutorWebSource[];
  errorKey?: TutorErrorKey;
  mode?: 'online' | 'local';
  eventId: string;
};

type TutorInput = {
  text: string;
  courseId: string;
  owner: string | null;
  history: SpokenTurn[];
  language: InterfaceLocale;
  signal: AbortSignal;
  channel: 'voice' | 'chat';
  questionId?: string;
  topicId?: string;
  isDeep?: boolean;
  style?: TutorExplainStyle;
};

function sourceLinks(source?: TutorSource): AgentLink[] {
  const links: AgentLink[] = [];
  const lesson = agentMaterialLink({ href: source?.lessonHref, title: source?.title });
  const answers = agentMaterialLink(source);
  if (lesson) links.push(lesson);
  if (answers && answers.href !== lesson?.href) links.push(answers);
  return links;
}

function safeWebSource(item: unknown): item is TutorWebSource {
  if (!item || typeof item !== 'object' || !('url' in item) || !('title' in item)) return false;
  if (typeof item.title !== 'string' || typeof item.url !== 'string') return false;
  try {
    const url = new URL(item.url);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * Sends a spoken question to /api/tutor and returns the reply to speak, full text with code
 * examples, links, and any strike/block warning metadata. Text chat uses the same transport.
 */
export async function askTutor(input: TutorInput): Promise<TutorReply> {
  const { owner, text, history, signal, ...context } = input;
  const eventId = crypto.randomUUID();
  const headers = await accountHeaders(owner, signal);
  const response = await fetch('/api/tutor', {
    method: 'POST',
    headers,
    cache: 'no-store',
    redirect: 'error',
    body: JSON.stringify({
      ...context,
      eventId,
      action: 'ask',
      interaction: 'conversation',
      userText: text,
      history: history.slice(-HISTORY_MESSAGES).map((turn) => ({
        role: turn.role,
        content: turn.content.slice(0, HISTORY_CHARACTERS),
      })),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(TUTOR_TIMEOUT_MS)]),
  });
  const data = await response.json();
  signal.throwIfAborted();
  const warning = data?.warning && typeof data.warning === 'object' ? data.warning : undefined;
  const reply = typeof data?.reply === 'string' ? data.reply.trim() : '';
  if (!response.ok || !reply) {
    const blocked = data?.error === 'tutor_blocked' || data?.error === 'profanity_blocked';
    if (blocked && reply) return { kind: 'error', text: reply, links: [], warning, eventId };
    const errorKey = response.ok ? 'tutorEmpty' : tutorErrorKey(response.status, data?.error);
    return {
      kind: 'error',
      text: LEARNING_UI_COPY[input.language][errorKey],
      errorKey,
      links: [],
      eventId,
    };
  }
  const source = typeof data.source?.title === 'string' ? data.source : undefined;
  const links = sourceLinks(source);
  return {
    eventId,
    mode: data.mode === 'online' ? 'online' : 'local',
    kind: warning
      ? 'notice'
      : data.mode === 'online'
        ? 'online'
        : links.length
          ? 'materials'
          : 'notice',
    text: reply,
    source,
    links,
    warning,
    webSources: Array.isArray(data.webSources)
      ? data.webSources.filter(safeWebSource).slice(0, 5)
      : undefined,
  };
}
