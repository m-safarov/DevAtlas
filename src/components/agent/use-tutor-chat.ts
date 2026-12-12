'use client';

import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { usePlanAccess } from '@/components/courses/use-practice-access';
import { LEARNING_UI_COPY, type TutorErrorKey } from '@/lib/learning-ui-copy';
import type { TutorExplainStyle } from '@/lib/tutor/shared';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import { askTutor, tutorPrompt, type SpokenTurn, type TutorReply } from './ask-tutor';
import { useTutorModeration } from './use-tutor-moderation';

export type ChatMessage = {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  error?: boolean;
  errorKey?: TutorErrorKey;
  followUp?: boolean;
} & Pick<TutorReply, 'source' | 'webSources' | 'warning' | 'mode'>;

export const STYLE_BUTTONS = {
  tg: { simpler: 'Содатар', another_example: 'Мисоли дигар', from_zero: 'Аз аввал' },
  ru: { simpler: 'Проще', another_example: 'Другой пример', from_zero: 'С нуля' },
  en: { simpler: 'Simpler', another_example: 'Another example', from_zero: 'From scratch' },
} as const;

const welcome: ChatMessage = { id: 'welcome', sender: 'assistant', text: '' };

export function useTutorChat(open: boolean) {
  const { user, configured } = useAccount();
  const owner = user?.id ?? null;
  const access = usePlanAccess('aiTutor', open);
  const courseId = useLearningStore((state) => state.selectedCourse);
  const language = useLearningStore((state) => state.contentLanguage);
  const uiLanguage = useLearningStore((state) => state.language);
  const selected = useAppStore((state) => state.tutorQuestion);
  const setSelected = useAppStore((state) => state.setTutorQuestion);
  const [blockedNotice, setBlockedNotice] = useTutorModeration(owner, open && Boolean(configured));
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [draft, setDraft] = useState('');
  const input = selected?.text ?? draft;
  function setInput(text: string) {
    if (selected) setSelected(null);
    setDraft(text);
  }
  const [loading, setLoading] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const history = useRef<SpokenTurn[]>([]);
  const lastSubject = useRef<{ text: string; id?: string } | null>(null);
  const disabled = access !== 'open' || Boolean(blockedNotice?.blocked);

  useEffect(() => {
    if (!open || disabled) return;
    return () => {
      const request = pending.current;
      if (!request) return;
      pending.current = null;
      request.abort();
      setLoading(false);
    };
  }, [open, owner, courseId, disabled]);

  async function send(deep = false, style: TutorExplainStyle = 'default') {
    if (disabled || pending.current || !open) return;
    const subject = selected ?? lastSubject.current;
    const preset = style !== 'default';
    if ((deep || preset) && !subject) return;
    const text = deep
      ? LEARNING_UI_COPY[language].promptDeep
      : preset
        ? STYLE_BUTTONS[uiLanguage][style]
        : input.trim();
    if (!text) return;
    const {
      query,
      followUp,
      isDeep,
      style: promptStyle,
    } = tutorPrompt(text, subject?.text, deep, style);
    const questionId = followUp ? subject?.id : selected?.text === text ? selected.id : undefined;
    const request = new AbortController();
    pending.current = request;
    setLoading(true);
    setMessages((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        sender: 'user',
        text: selected && deep ? selected.text : text,
        followUp: followUp && !selected,
      },
    ]);
    setSelected(null);
    if (selected || (!deep && !preset)) setDraft('');

    try {
      const reply = await askTutor({
        text: query,
        courseId,
        owner,
        language,
        questionId,
        channel: 'chat',
        isDeep,
        topicId: window.location.pathname.match(/^\/(?:[a-z]{2}\/)?lesson\/([^/]+)$/)?.[1],
        style: promptStyle,
        signal: request.signal,
        history: history.current,
      });
      if (request.signal.aborted) return;
      if (reply.warning?.blocked) setBlockedNotice(reply.warning);
      if (reply.kind !== 'error' && !reply.warning) {
        // A glossary entry or a lesson in a different course is not a quiz ID for this course.
        const source = reply.source;
        const sourceId =
          source?.courseId === courseId &&
          source.questionId !== source.topicId &&
          !source.questionId?.startsWith('glossary:')
            ? source.questionId
            : undefined;
        lastSubject.current = {
          text: followUp && subject ? subject.text : query,
          id: questionId ?? sourceId,
        };
        history.current = [
          ...history.current,
          { role: 'user' as const, content: query },
          { role: 'assistant' as const, content: reply.text },
        ].slice(-4);
      }
      const { text: answer, source, warning, webSources, errorKey, mode } = reply;
      setMessages((previous) => [
        ...previous,
        {
          id: reply.eventId,
          sender: 'assistant',
          text: answer,
          source,
          warning,
          webSources,
          errorKey,
          mode,
          error: reply.kind === 'error',
        },
      ]);
    } catch {
      if (!request.signal.aborted)
        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            sender: 'assistant',
            text: '',
            error: true,
            errorKey: 'tutorConnection',
          },
        ]);
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  return {
    access,
    owner,
    language,
    uiLanguage,
    courseId,
    input,
    setInput,
    messages,
    loading,
    send,
    blockedNotice,
    setBlockedNotice,
    composerDisabled: disabled || loading,
    hasSubject:
      Boolean(selected) ||
      messages.some(
        (message) =>
          message.sender === 'assistant' &&
          message.id !== 'welcome' &&
          !message.error &&
          !message.warning,
      ),
  };
}
