'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { buildPuzzle } from '@/lib/games/code-order';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { courseSectionHref } from '@/lib/courses/links';
import type { CoursePlanDay, CoursePlanLesson } from '@/lib/courses/plan';
import { courseText, type CourseLesson } from '@/lib/courses/schema';
import { COPY } from '@/lib/i18n';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useLearningStore } from '@/stores/learning-store';
import { Extra, FlowDemo, FlowPrediction, StepCard } from './lesson-flow';
import { useDayCopy } from './lesson-flow-copy';

function OrderGameLoading() {
  const language = useLearningStore((state) => state.language);
  return <p role="status">{COPY[language].loading}</p>;
}

const CodeOrderGame = dynamic(
  () => import('@/components/games/code-order-game').then((module) => module.CodeOrderGame),
  { loading: OrderGameLoading },
);

/** Step 1: the short lesson. The first section is open, everything else is one click away. */
export function LearnStep({
  courseId,
  lesson,
  plan,
  studied,
  hash,
}: {
  courseId: ImportedCourseId;
  lesson: CourseLesson;
  plan: CoursePlanDay<CoursePlanLesson>[];
  studied: boolean;
  hash: string;
}) {
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const completeCourseLesson = useLearningStore((state) => state.completeCourseLesson);
  const copy = COPY[language];
  const ui = LEARNING_UI_COPY[language];
  const t = useDayCopy();
  const text = (value: CourseLesson['title']) => courseText(value, contentLanguage);
  const flow = lesson.learningFlow;
  const sections = useRef<HTMLDivElement>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [gameOpened, setGameOpened] = useState(false);

  useEffect(() => {
    if (!hash.startsWith(`#${lesson.id}-section-`)) return;
    // The lesson can mount after the browser has tried to resolve the fragment.
    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== hash) return;
      const target = document.getElementById(hash.slice(1));
      if (!(target instanceof HTMLDetailsElement) || !sections.current?.contains(target)) return;
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, lesson.id]);

  // The order game only exists when the lesson has enough code lines or steps.
  const locale = contentLanguage === 'tg' || contentLanguage === 'en' ? contentLanguage : 'ru';
  const hasGame =
    buildPuzzle(
      lesson.sections.map((section) => ({
        code: section.code,
        title: section.title[locale] ?? section.title.ru,
      })),
      lesson.id,
    ) !== null;

  function toggleAll() {
    const next = !allOpen;
    setAllOpen(next);
    sections.current
      ?.querySelectorAll<HTMLDetailsElement>('details[data-lesson-section]')
      .forEach((element, index) => {
        element.open = next || index === 0;
      });
  }

  return (
    <StepCard step="learn" title={t('learn')} done={studied}>
      <div className="grid gap-2" ref={sections}>
        {lesson.sections.length > 1 && (
          <button type="button" className="text-link justify-self-end text-sm" onClick={toggleAll}>
            {allOpen ? t('collapse') : t('expand')}
          </button>
        )}
        {lesson.sections.map((part, index) => (
          <Extra
            key={index}
            section
            open={index === 0}
            id={`${lesson.id}-section-${index}`}
            summary={text(part.title)}
          >
            <TopicParts lesson={lesson} index={index} />
          </Extra>
        ))}
      </div>

      {flow && <FlowDemo flow={flow} />}
      {flow && <FlowPrediction flow={flow} lessonId={lesson.id} />}
      {hasGame && (
        <Extra summary={t('game')} onOpen={() => setGameOpened(true)}>
          {gameOpened && <CodeOrderGame sections={lesson.sections} seed={lesson.id} />}
        </Extra>
      )}

      {lesson.prerequisiteDays?.length ? (
        <Extra summary={ui.connections}>
          <p>{ui.connectionsIntro}</p>
          {lesson.prerequisiteDays.map((previous) => {
            const previousDay = plan.find((item) => item.day === previous);
            if (!previousDay) return null;
            return (
              <Link
                key={previous}
                className="text-link"
                prefetch={false}
                href={courseSectionHref(courseId, 'home', previous)}
              >
                {ui.day} {previous} — {text(previousDay.lesson.title)}
              </Link>
            );
          })}
        </Extra>
      ) : null}

      <div>
        <button
          className="button primary"
          disabled={studied}
          onClick={() => completeCourseLesson(courseId, lesson.id)}
        >
          {studied && <CheckCircle2 size={16} aria-hidden="true" />}
          {studied ? copy.completed : copy.markLearned}
        </button>
      </div>
    </StepCard>
  );
}

/** First paragraph of a text, and the rest (folded under "More"). */
function splitLead(body: string): [string, string] {
  const parts = body.trim().split(/\n\s*\n/);
  return [parts[0] ?? '', parts.slice(1).join('\n\n')];
}

/**
 * One topic in a fixed, short order: What is it? → question → answer → example.
 * Only the presentation changes; the authored text and IDs stay the same.
 */
function TopicParts({ lesson, index }: { lesson: CourseLesson; index: number }) {
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const t = useDayCopy();
  const text = (value: CourseLesson['title']) => courseText(value, contentLanguage);
  const part = lesson.sections[index];
  const question = lesson.questions.find((item) => item.relatedSection === index);
  const [lead, rest] = splitLead(text(part.body));
  const label = 'text-xs font-semibold tracking-wide text-brand uppercase';
  return (
    <div className="grid gap-4" data-topic-parts="">
      <div className="grid gap-1">
        <span className={label}>{t('whatIs')}</span>
        <p className="preserve-lines m-0">{lead}</p>
        {rest && (
          <details>
            <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
              {t('more')}
            </summary>
            <p className="preserve-lines mt-2 mb-0">{rest}</p>
          </details>
        )}
      </div>
      {question && (
        <div className="grid gap-1">
          <span className={label}>{t('question')}</span>
          <p className="m-0 font-medium">{text(question.question)}</p>
          <details>
            <summary className="cursor-pointer text-sm font-medium text-brand">
              {t('showAnswer')}
            </summary>
            <p className="preserve-lines mt-2 mb-0">{text(question.answer)}</p>
          </details>
        </div>
      )}
      {part.code && (
        <div className="grid gap-1">
          <span className={label}>{t('sample')}</span>
          <pre tabIndex={0}>
            <code>{part.code}</code>
          </pre>
          {part.output && (
            <p className="m-0 text-sm">
              <span className="font-medium">{t('result')}: </span>
              <code className="preserve-lines">{text(part.output)}</code>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
