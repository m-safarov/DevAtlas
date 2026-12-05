'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import type { ContentLocale, InterfaceLocale } from '@/lib/locale';

const AUDIO_COPY: Record<
  InterfaceLocale,
  {
    listen: string;
    pause: string;
    resume: string;
    stop: string;
    unsupported: string;
    reading: string;
  }
> = {
  tg: {
    listen: 'Гӯш кардани дарс',
    pause: 'Таваққуф',
    resume: 'Идома',
    stop: 'Қатъ',
    unsupported: 'Аудио (TTS) дар ин браузер дастрас нест.',
    reading: 'Хонда истодааст…',
  },
  ru: {
    listen: 'Слушать урок',
    pause: 'Пауза',
    resume: 'Продолжить',
    stop: 'Стоп',
    unsupported: 'Озвучка (TTS) недоступна в этом браузере.',
    reading: 'Озвучивается…',
  },
  en: {
    listen: 'Listen to lesson',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    unsupported: 'Audio TTS is not supported in this browser.',
    reading: 'Reading aloud…',
  },
  es: {
    listen: 'Escuchar lección',
    pause: 'Pausar',
    resume: 'Reanudar',
    stop: 'Detener',
    unsupported: 'Audio TTS no disponible en este navegador.',
    reading: 'Leyendo…',
  },
};

export function splitSpeechChunks(text: string, maxLen = 220): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?…])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < sentence.length; i += maxLen) {
        chunks.push(sentence.slice(i, i + maxLen).trim());
      }
      continue;
    }
    if ((current + ' ' + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

function speechLangFor(contentLocale: ContentLocale): string {
  if (contentLocale === 'en') return 'en-US';
  if (contentLocale === 'tg') return 'tg-TJ';
  return 'ru-RU';
}

export function LessonAudioPlayer({
  title,
  text,
  locale,
  contentLocale,
}: {
  title: string;
  text: string;
  locale: InterfaceLocale;
  contentLocale: ContentLocale;
}) {
  const copy = AUDIO_COPY[locale];
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'unsupported'>('idle');
  const [rate, setRate] = useState<0.85 | 1 | 1.25>(1);
  const cancelledRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [title, text]);

  function stopSpeech() {
    cancelledRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  }

  function startSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setStatus('unsupported');
      return;
    }
    const synth = window.speechSynthesis;
    if (status === 'paused') {
      synth.resume();
      setStatus('playing');
      return;
    }
    synth.cancel();
    cancelledRef.current = false;
    const chunks = splitSpeechChunks(`${title}. ${text}`);
    if (chunks.length === 0) return;

    const lang = speechLangFor(contentLocale);
    const voices = synth.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2))) ??
      (contentLocale === 'tg' ? voices.find((v) => v.lang.toLowerCase().startsWith('ru')) : undefined);

    setStatus('playing');
    let idx = 0;

    const speakNext = () => {
      if (cancelledRef.current || idx >= chunks.length) {
        setStatus('idle');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      utterance.lang = matchedVoice?.lang ?? (contentLocale === 'tg' ? 'ru-RU' : lang);
      if (matchedVoice) utterance.voice = matchedVoice;
      utterance.rate = rate;
      utterance.onend = () => {
        idx++;
        speakNext();
      };
      utterance.onerror = () => {
        setStatus('idle');
      };
      synth.speak(utterance);
    };

    speakNext();
  }

  function pauseSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5" aria-live="polite">
      {status === 'playing' ? (
        <button
          type="button"
          onClick={pauseSpeech}
          className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-xs font-semibold text-foreground"
        >
          <Pause size={14} aria-hidden="true" />
          {copy.pause}
        </button>
      ) : (
        <button
          type="button"
          onClick={startSpeech}
          className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 text-xs font-semibold text-foreground hover:bg-muted"
        >
          {status === 'paused' ? <Play size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
          {status === 'paused' ? copy.resume : copy.listen}
        </button>
      )}
      {(status === 'playing' || status === 'paused') && (
        <>
          <button
            type="button"
            onClick={stopSpeech}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Square size={12} aria-hidden="true" />
            {copy.stop}
          </button>
          <button
            type="button"
            onClick={() => setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 0.85 : 1))}
            className="inline-flex h-10 items-center rounded-xl border border-border bg-background px-2.5 text-xs font-semibold tabular-nums text-muted-foreground hover:text-foreground"
            aria-label="Audio speed"
          >
            {rate}x
          </button>
        </>
      )}
      {status === 'unsupported' && (
        <span className="text-xs text-muted-foreground">{copy.unsupported}</span>
      )}
    </div>
  );
}
