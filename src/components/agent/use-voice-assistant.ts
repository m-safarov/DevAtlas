'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import type { AgentLink } from '@/lib/agent/agent-reply';
import { guideContext, siteGuideAnswer } from '@/lib/agent/site-agent';
import { guideLanguage } from '@/lib/agent/guide-text';
import { matchVoiceCommand } from '@/lib/agent/voice-commands';
import { spokenText } from '@/lib/agent/voice-answer';
import type { InterfaceLocale } from '@/lib/locale';
import { useTutorModeration } from './use-tutor-moderation';
import { smalltalkKind, smalltalkLanguage, smalltalkReply } from '@/lib/tutor/smalltalk';
import { useAppStore } from '@/stores/app-store';
import { askTutor, tutorPrompt, type SpokenTurn } from './ask-tutor';
import { AGENT_COPY } from './site-agent-copy';
import {
  SPEECH_LOCALE,
  recognitionConstructor,
  speak,
  stopSpeaking,
  type Recognition,
} from './speech';

export type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';
export type VoiceNotice = '' | 'noSpeech' | 'micDenied' | 'languageUnsupported' | 'noVoiceOutput';

const MAX_SPOKEN_QUESTION = 400;
const NO_PROGRESS = {
  completedTopics: [],
  completedPractice: [],
  confirmedDays: [],
  masteredQuestions: [],
};
const noSubscription = () => () => undefined;

interface Progress {
  completedTopics: readonly string[];
  completedPractice: readonly string[];
  confirmedDays: readonly string[];
  masteredQuestions: readonly string[];
  drafts?: Record<string, string>;
}

/** Extracts formatted code example blocks (fenced ``` or `Code:` sections) from a tutor reply. */
export function extractCodeExamples(raw: string): string[] {
  const examples: string[] = [];
  const fenced = raw.matchAll(/```[a-z0-9+#-]*\n([\s\S]*?)```/gi);
  for (const match of fenced) {
    const code = match[1]?.trim();
    if (code) examples.push(code);
  }
  if (examples.length === 0) {
    const labeled = raw.match(/(?:^|\n)(?:Code|Код|Мисоли код):\s*\n([\s\S]+?)(?:\n\n|$)/i);
    const code = labeled?.[1]?.trim();
    if (code) examples.push(code);
  }
  return examples.slice(0, 2);
}

/**
 * The voice assistant's brain: listens once per tap, decides what was asked
 * (a command, a question about the site, a greeting or a course question),
 * opens a lesson on request, speaks verified answers with the selected studio voice
 * while streaming live audio level for the 3D avatar, and displays typed explanations + code.
 */
export function useVoiceAssistant({
  language,
  owner,
  courseId,
  progress,
  open,
  connected,
}: {
  open: boolean;
  connected: boolean;
  language: InterfaceLocale;
  owner: string | null;
  courseId: string;
  progress?: Progress;
}) {
  const router = useRouter();
  const copy = AGENT_COPY[language];
  const supported = useSyncExternalStore(
    noSubscription,
    () => recognitionConstructor() !== null,
    () => false,
  );
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [heard, setHeard] = useState('');
  const [caption, setCaption] = useState('');
  const [codeExamples, setCodeExamples] = useState<string[]>([]);
  const [links, setLinks] = useState<AgentLink[]>([]);
  const [notice, setNotice] = useState<VoiceNotice>('');
  const [warning, setWarning] = useTutorModeration(owner, open && connected);
  const canListen = open && !warning?.blocked;
  const [audioLevel, setAudioLevel] = useState(0);
  const [navigatedHref, setNavigatedHref] = useState<string | null>(null);

  const recognition = useRef<Recognition | null>(null);
  const transcript = useRef('');
  const failed = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const turns = useRef<SpokenTurn[]>([]);
  const lastSubject = useRef<string | undefined>(undefined);
  // Every spoken answer gets a number so a cancelled answer cannot end a newer one.
  const speechId = useRef(0);
  const latest = useRef<(text: string) => Promise<void>>(async () => undefined);

  const say = useCallback(
    (
      text: string,
      nextLinks: AgentLink[] = [],
      textLanguage: InterfaceLocale = language,
      options: { rawText?: string; preferServer?: boolean; eventId?: string } = {},
    ) => {
      const spoken = spokenText(text);
      const id = ++speechId.current;
      setCaption(spoken);
      setCodeExamples(options.rawText ? extractCodeExamples(options.rawText) : []);
      setLinks(nextLinks.slice(0, 2));
      if (connected && options.preferServer === false) {
        setPhase('idle');
        return;
      }
      setPhase('speaking');
      const started = speak(
        spoken,
        textLanguage,
        () => {
          if (speechId.current === id) {
            setAudioLevel(0);
            setPhase('idle');
          }
        },
        {
          preferServer: connected && options.preferServer !== false,
          owner,
          eventId: options.eventId,
          onUnavailable: () => {
            if (speechId.current === id) setNotice('noVoiceOutput');
          },
          onLevel: (lvl) => {
            if (speechId.current === id) setAudioLevel(lvl);
          },
        },
      );
      if (!started) {
        setNotice('noVoiceOutput');
        setPhase('idle');
      }
    },
    [language, owner, connected],
  );

  /** Stops listening, speaking and any answer that is still on its way. */
  const cancelAll = useCallback(() => {
    speechId.current++;
    pending.current?.abort();
    pending.current = null;
    const active = recognition.current;
    recognition.current = null;
    if (active) {
      active.onend = null;
      active.onresult = null;
      active.onerror = null;
      if (active.abort) active.abort();
      else active.stop();
    }
    stopSpeaking();
    setAudioLevel(0);
    setPhase('idle');
  }, []);

  const handle = async (text: string) => {
    setNavigatedHref(null);
    const command = matchVoiceCommand(text, courseId);
    if (command?.type === 'stop') {
      cancelAll();
      return;
    }
    if (command?.type === 'help') return say(copy.help, [], language);
    if (command?.type === 'tutor') {
      say(copy.tutorOpened, [], language);
      useAppStore.getState().setTutorDrawerOpen(true);
      return;
    }
    if (command?.type === 'navigate') {
      say(copy.nav[command.target], [], language);
      setNavigatedHref(command.href);
      router.push(command.href);
      return;
    }
    const talk = connected ? null : smalltalkKind(text);
    if (talk === 'greeting') return say(copy.greeting, [], language);
    if (talk === 'capabilities') return say(copy.help, [], language);
    if (talk) {
      const spokenIn = smalltalkLanguage(text, language);
      return say(smalltalkReply(talk, spokenIn, text), [], spokenIn);
    }

    // Questions about the platform are answered by the guide, without a network request.
    const guide = connected
      ? null
      : siteGuideAnswer(
          text,
          guideContext({ language, selectedCourse: courseId, progress: progress ?? NO_PROGRESS }),
        );
    if (guide) return say(guide.reply, guide.links, guideLanguage(language));

    // Questions about a topic go to the tutor, which keeps its own sign-in, moderation & budget gates.
    setPhase('thinking');
    const request = new AbortController();
    pending.current = request;
    const { query, followUp, isDeep, style } = tutorPrompt(text, lastSubject.current);
    try {
      const reply = await askTutor({
        channel: 'voice',
        text: query,
        isDeep,
        style,
        courseId,
        owner,
        history: turns.current,
        language,
        signal: request.signal,
      });
      if (request.signal.aborted) return;
      if (reply.warning) setWarning(reply.warning);
      if (reply.kind !== 'error' && !reply.warning) {
        if (!followUp) lastSubject.current = query;
        turns.current = [
          ...turns.current,
          { role: 'user' as const, content: query },
          { role: 'assistant' as const, content: reply.text },
        ].slice(-4);
      }
      // Only explicit navigation commands can move the learner away from the current exercise.
      say(reply.text, reply.links, language, {
        rawText: reply.text,
        eventId: reply.eventId,
        preferServer: reply.kind !== 'error' && !reply.warning,
      });
    } catch {
      if (!request.signal.aborted) say(copy.unavailable, [], language, { preferServer: false });
    } finally {
      if (pending.current === request) pending.current = null;
    }
  };
  useEffect(() => {
    latest.current = handle;
  });

  /**
   * Listens once. Chrome has no Tajik recognizer, so Tajik falls back to Russian,
   * which people in Tajikistan often speak too.
   */
  const listen = useCallback(function run(lang: string, canFallBack: boolean) {
    const Constructor = recognitionConstructor();
    if (!Constructor) return;
    const next = new Constructor();
    next.lang = lang;
    next.interimResults = true;
    next.continuous = false;
    let languageMissing = false;
    next.onresult = (event) => {
      if (recognition.current !== next) return;
      const text = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim()
        .slice(0, MAX_SPOKEN_QUESTION);
      transcript.current = text;
      setHeard(text);
    };
    next.onerror = (event) => {
      if (recognition.current !== next) return;
      failed.current = true;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed')
        setNotice('micDenied');
      else if (event.error === 'language-not-supported') {
        languageMissing = true;
        if (!canFallBack) setNotice('languageUnsupported');
      } else if (event.error !== 'aborted') setNotice('noSpeech');
    };
    next.onend = () => {
      if (recognition.current !== next) return;
      recognition.current = null;
      if (languageMissing && canFallBack) {
        failed.current = false;
        transcript.current = '';
        setHeard('');
        run('ru-RU', false);
        return;
      }
      const text = transcript.current.trim();
      if (text && !failed.current) void latest.current(text);
      else {
        setPhase('idle');
        if (!failed.current) setNotice('noSpeech');
      }
    };
    recognition.current = next;
    try {
      next.start();
      setPhase('listening');
    } catch (error) {
      recognition.current = null;
      const denied =
        error instanceof DOMException &&
        (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      setNotice(denied ? 'micDenied' : 'noSpeech');
      setPhase('idle');
    }
  }, []);

  const start = useCallback(() => {
    if (!canListen) return;
    if (recognition.current) {
      // A second tap while listening finishes the recording.
      recognition.current.stop();
      return;
    }
    if (!recognitionConstructor()) return;
    cancelAll();
    transcript.current = '';
    failed.current = false;
    setHeard('');
    setCaption('');
    setCodeExamples([]);
    setLinks([]);
    setNotice('');
    setNavigatedHref(null);
    listen(SPEECH_LOCALE[language], language === 'tg');
  }, [canListen, cancelAll, language, listen]);

  // Leaving the page stops listening, speaking and any pending answer.
  // Opening chat or losing access can hide this mounted panel without leaving the page.
  useEffect(() => {
    if (canListen) return cancelAll;
  }, [canListen, cancelAll]);

  return {
    supported,
    phase,
    heard,
    caption,
    codeExamples,
    links,
    notice,
    warning,
    setWarning,
    audioLevel,
    navigatedHref,
    start,
    stop: cancelAll,
  };
}
