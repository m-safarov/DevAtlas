'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, PanelsTopLeft } from 'lucide-react';
import type { InterfaceLocale } from '@/lib/locale';
import type { ContentLanguage } from '@/lib/translate';
import { billingFetch } from '@/lib/billing/billing-client';
import { COPY } from '@/lib/i18n';
import type { CourseId } from '@/lib/courses/ids';
import type { LessonSlide } from '@/lib/learning/presentation';
import styles from './paid-lesson-presentation.module.css';

const LABELS = {
  en: {
    open: 'Open presentation',
    close: 'Return to reading',
    presentation: 'Lesson presentation',
    example: 'Example',
    mistake: 'Common mistake',
    result: 'Result',
    goals: 'What you’ll learn',
    practice: 'Try it yourself',
    summary: 'What to remember',
    unavailable: 'Could not open the slides. Return to reading and try again.',
    check: 'Check your understanding',
    reveal: 'Show the answer',
    select: 'Go to slide',
    previous: 'Previous',
    next: 'Next',
    position: (current: number, total: number) => `Slide ${current} of ${total}`,
  },
  ru: {
    open: 'Открыть презентацию',
    close: 'Вернуться к чтению',
    presentation: 'Презентация урока',
    example: 'Пример',
    mistake: 'Частая ошибка',
    result: 'Результат',
    goals: 'Чему вы научитесь',
    practice: 'Попробуйте сами',
    summary: 'Что запомнить',
    unavailable: 'Слайды не открылись. Вернитесь к чтению и попробуйте снова.',
    check: 'Проверьте себя',
    reveal: 'Показать ответ',
    select: 'Перейти к слайду',
    previous: 'Назад',
    next: 'Далее',
    position: (current: number, total: number) => `Слайд ${current} из ${total}`,
  },
  tg: {
    open: 'Кушодани презентатсия',
    close: 'Бозгашт ба хониш',
    presentation: 'Презентатсияи дарс',
    example: 'Намуна',
    mistake: 'Хатои маъмул',
    result: 'Натиҷа',
    goals: 'Чиро меомӯзед',
    practice: 'Худатон санҷед',
    summary: 'Чиро дар хотир доред',
    unavailable: 'Слайдҳо кушода нашуданд. Ба хониш баргардед ва дубора кӯшиш кунед.',
    check: 'Донишатонро бисанҷед',
    reveal: 'Нишон додани ҷавоб',
    select: 'Интихоби слайд',
    previous: 'Ба қафо',
    next: 'Ба пеш',
    position: (current: number, total: number) => `Слайди ${current} аз ${total}`,
  },
  es: {
    open: 'Abrir presentación',
    close: 'Volver a la lectura',
    presentation: 'Presentación de la lección',
    example: 'Ejemplo',
    mistake: 'Error frecuente',
    result: 'Resultado',
    goals: 'Qué vas a aprender',
    practice: 'Pruébalo por tu cuenta',
    summary: 'Qué recordar',
    unavailable: 'No se pudieron abrir las diapositivas. Vuelve a la lectura e inténtalo de nuevo.',
    check: 'Comprueba lo aprendido',
    reveal: 'Mostrar la respuesta',
    select: 'Ir a la diapositiva',
    previous: 'Anterior',
    next: 'Siguiente',
    position: (current: number, total: number) => `Diapositiva ${current} de ${total}`,
  },
};

type PresentationProps = {
  allowed: boolean;
  source: { course: CourseId; lesson: string; lang: ContentLanguage };
  language: InterfaceLocale;
  readingFragment?: string;
  headingLevel?: 2 | 3;
  children: React.ReactNode;
};

export function PaidLessonFormat({
  allowed,
  source,
  language,
  readingFragment = '',
  headingLevel = 2,
  children,
}: PresentationProps) {
  const labels = LABELS[language];
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<LessonSlide[] | 'failed' | null>(null);
  const query = new URLSearchParams(source).toString();
  const selection = query + readingFragment;
  const [previousSelection, setPreviousSelection] = useState(selection);
  const toggle = useRef<HTMLButtonElement>(null);
  const deck = useRef<HTMLElement>(null);
  const id = useId();
  const Heading = headingLevel === 3 ? 'h3' : 'h2';

  if (previousSelection !== selection) {
    setPreviousSelection(selection);
    setOpen(false);
    setIndex(0);
    setLoaded(null);
  }
  if (!allowed && (open || index !== 0)) {
    setOpen(false);
    setIndex(0);
  }

  const shouldFetch = allowed && open;
  useEffect(() => {
    if (!shouldFetch) return;
    deck.current?.focus({ preventScroll: true });
    const controller = new AbortController();
    billingFetch<{ slides: LessonSlide[] }>(`/api/learning/presentation?${query}`, {
      signal: controller.signal,
    }).then(
      (data) => {
        if (!controller.signal.aborted)
          setLoaded(Array.isArray(data?.slides) && data.slides.length ? data.slides : 'failed');
      },
      () => { if (!controller.signal.aborted) setLoaded('failed'); },
    );
    return () => controller.abort();
  }, [shouldFetch, query]);

  if (!open && loaded) setLoaded(null);
  const slides = Array.isArray(loaded) ? loaded : [];
  let exampleNumber = 0;
  const titles = slides.map((slide) => {
    if (slide.kind === 'explanation') return slide.title;
    if (slide.kind === 'example') return `${labels.example} ${++exampleNumber}`;
    if (slide.kind === 'check') return labels.check;
    return labels[slide.kind];
  });
  const current = Math.max(0, Math.min(index, slides.length - 1));
  const slide = slides[current];
  const position = labels.position(current + 1, slides.length);

  function goTo(next: number) {
    if (next >= 0 && next < slides.length) setIndex(next);
  }

  return (
    <>
      {allowed && (
        <>
          <button
            type="button"
            ref={toggle}
            className={`button subtle ${styles.toggle}`}
            lang={language}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => {
              setIndex(0);
              setOpen(!open);
            }}
          >
            <PanelsTopLeft size={17} aria-hidden="true" />
            {open ? labels.close : labels.open}
          </button>
          <section
            id={id}
            ref={deck}
            className={styles.deck}
            lang={language}
            aria-label={labels.presentation}
            hidden={!open}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
                toggle.current?.focus({ preventScroll: true });
                return;
              }
              if (event.target !== event.currentTarget) return;
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                goTo(current + (event.key === 'ArrowLeft' ? -1 : 1));
              }
            }}
            tabIndex={0}
          >
            {open && !slide && loaded === 'failed' && <p role="alert">{labels.unavailable}</p>}
            {open && !slide && loaded !== 'failed' && <p role="status">{COPY[language].loading}</p>}
            {open && slide && (
              <>
                <div className={styles.toolbar}>
                  <div className={styles.progress}>
                    <span role="status" aria-atomic="true">
                      {position}
                      <span
                        className="sr-only"
                        lang={slide.kind === 'explanation' ? slide.titleLanguage : undefined}
                      >
                        {`. ${titles[current]}`}
                      </span>
                    </span>
                    <progress
                      aria-label={labels.presentation}
                      value={current + 1}
                      max={slides.length}
                    />
                  </div>
                  <div className={styles.navigation}>
                    <button
                      type="button"
                      className="button subtle"
                      aria-disabled={current === 0}
                      onClick={() => goTo(current - 1)}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      {labels.previous}
                    </button>
                    <button
                      type="button"
                      className="button subtle"
                      aria-disabled={current === slides.length - 1}
                      onClick={() => goTo(current + 1)}
                    >
                      {labels.next}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <label className={styles.slidePicker}>
                    {labels.select}
                    <select value={current} onChange={(event) => goTo(Number(event.target.value))}>
                      {slides.map((item, i) => (
                        <option
                          key={i}
                          value={i}
                          lang={item.kind === 'explanation' ? item.titleLanguage : undefined}
                        >
                          {i + 1}. {titles[i]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <article className={styles.slide} aria-labelledby={`${id}-title`}>
                  <Heading
                    id={`${id}-title`}
                    className={styles.title}
                    lang={slide.kind === 'explanation' ? slide.titleLanguage : undefined}
                  >
                    {titles[current]}
                  </Heading>
                  {slide.kind === 'explanation' &&
                    slide.paragraphs.map((paragraph, i) => (
                      <p key={i} lang={slide.bodyLanguage}>
                        {paragraph}
                      </p>
                    ))}
                  {slide.kind === 'example' && (
                    <>
                      {'code' in slide ? (
                        <pre tabIndex={0}><code>{slide.code}</code></pre>
                      ) : (
                        <p lang={slide.language}>{slide.text}</p>
                      )}
                      {'output' in slide && slide.output && (
                        <div>
                          <p>{labels.result}</p>
                          <pre tabIndex={0} lang={slide.output.language}><code>{slide.output.text}</code></pre>
                        </div>
                      )}
                    </>
                  )}
                  {slide.kind === 'mistake' && (
                    <div className={styles.mistake}>
                      {slide.prompt && <p lang={slide.language}>{slide.prompt}</p>}
                      <p lang={slide.language}>{slide.text}</p>
                      {slide.correction && <p lang={slide.language}>{slide.correction}</p>}
                    </div>
                  )}
                  {'steps' in slide && (
                    <ol lang={slide.language}>
                      {slide.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  )}
                  {slide.kind === 'check' && (
                    <>
                      <p lang={slide.questionLanguage}>{slide.question}</p>
                      <details key={current}>
                        <summary>{labels.reveal}</summary>
                        <p lang={slide.answerLanguage}>{slide.answer}</p>
                        {slide.feedback && <p lang={slide.answerLanguage}>{slide.feedback}</p>}
                      </details>
                    </>
                  )}
                </article>
              </>
            )}
          </section>
        </>
      )}
      <div className={styles.reading} hidden={allowed && open && Boolean(slide)}>{children}</div>
    </>
  );
}
