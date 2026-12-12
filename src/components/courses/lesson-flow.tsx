'use client';
import { useState, type ReactNode } from 'react';
import { CheckCircle2, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LEARNING_FLOW_STAGES } from '@/lib/courses/learning-flow';
import type { DeliveredLearningFlow } from '@/lib/courses/schema';
import { localAssessment, localReview, useDayCopy, useFlowText } from './lesson-flow-copy';
import { CodeTrace, HtmlDocumentExplorer } from './lesson-flow-demos';

// One day is three short steps: Learn → Practice → Check.
// The authored flow data (goals, prediction, demo, guided practice, recap) lives in
// collapsible blocks inside those steps, so a beginner sees the main path first.

export type DayStep = (typeof LEARNING_FLOW_STAGES)[number];
/** Anchor id of one step on the day page. */
const stepAnchor = (step: DayStep) => `day-${step}`;

const STEPS: readonly DayStep[] = ['learn', 'practice', 'check'];

/** One numbered step of the day. */
export function StepCard({
  step,
  title,
  done,
  children,
}: {
  step: DayStep;
  title: string;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={stepAnchor(step)}
      aria-labelledby={`${stepAnchor(step)}-title`}
      className="grid min-w-0 scroll-mt-24 grid-cols-1 gap-4 border-t border-border pt-6"
    >
      <h3
        id={`${stepAnchor(step)}-title`}
        className="flex items-center gap-2.5 text-lg font-semibold text-foreground"
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-full text-sm',
            done ? 'bg-success-soft text-success' : 'bg-primary-soft text-brand',
          )}
        >
          {done ? <CheckCircle2 size={17} /> : STEPS.indexOf(step) + 1}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** A collapsed extra: one line until the learner opens it. */
export function Extra({
  summary,
  open,
  id,
  section,
  onOpen,
  children,
}: {
  summary: ReactNode;
  open?: boolean;
  id?: string;
  /** Marks a lesson theory section, so the "open all" button can find it. */
  section?: boolean;
  onOpen?: () => void;
  children: ReactNode;
}) {
  return (
    <details
      id={id}
      open={open}
      onToggle={onOpen && ((event) => {
        if (event.currentTarget.open) onOpen();
      })}
      data-lesson-section={section ? '' : undefined}
      className="group min-w-0 scroll-mt-24 rounded-xl border border-border bg-muted/40"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-[15px] font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{summary}</span>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
        />
      </summary>
      <div className="grid min-w-0 grid-cols-1 gap-3 border-t border-border px-4 py-4 text-[15px] leading-7">
        {children}
      </div>
    </details>
  );
}

const list = 'grid list-disc gap-1.5 pl-5 marker:text-brand';

/** "What will change?" question with a hint and an explanation. */
export function FlowPrediction({ flow, lessonId }: { flow: DeliveredLearningFlow; lessonId: string }) {
  const { text, label } = useFlowText();
  const t = useDayCopy();
  const [answer, setAnswer] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const passed = answer === flow.prediction.correctIndex;
  return (
    <Extra summary={t('guess')} id={`${lessonId}-flow-understand`}>
      <fieldset className="assessment-question">
        <legend>{text(flow.prediction.prompt)}</legend>
        <p className="small muted">{label('predict')}</p>
        {flow.prediction.options.map((option, index) => (
          <label className="assessment-choice" key={index}>
            <input
              type="radio"
              name={lessonId + '-prediction'}
              checked={answer === index}
              onChange={() => setAnswer(index)}
            />
            {text(option)}
          </label>
        ))}
        <button className="button subtle" type="button" onClick={() => setHint(true)}>
          {label('hint')}
        </button>
        {hint && <p>{text(flow.prediction.hint)}</p>}
        {answer !== null && (
          <p role="status">
            {passed
              ? `${label('correct')}. ${text(flow.prediction.explanation)}`
              : `${label('retry')}. ${text(flow.prediction.hint)}`}
          </p>
        )}
      </fieldset>
    </Extra>
  );
}

/** The worked example: a clickable HTML document or a line-by-line code walk. */
export function FlowDemo({ flow }: { flow: DeliveredLearningFlow }) {
  const { language } = useFlowText();
  const t = useDayCopy();
  return (
    <Extra summary={t('example')}>
      {flow.demo.kind === 'html-document' ? (
        <HtmlDocumentExplorer key={language} demo={flow.demo} />
      ) : (
        <CodeTrace key={language} demo={flow.demo} />
      )}
    </Extra>
  );
}

/** Small guided steps to try before the independent task. */
export function FlowGuided({ flow }: { flow: DeliveredLearningFlow }) {
  const { text, label } = useFlowText();
  const t = useDayCopy();
  if (!flow.guidedPractice) return null;
  return (
    <Extra summary={t('warmup')}>
      <ol className="grid list-decimal gap-1.5 pl-5 marker:text-brand">
        {flow.guidedPractice.steps.map((step, index) => (
          <li key={index}>{text(step)}</li>
        ))}
      </ol>
      <details>
        <summary className="cursor-pointer font-medium">{label('hint')}</summary>
        <p className="mt-2">{text(flow.guidedPractice.hint)}</p>
      </details>
      <p>{text(flow.guidedPractice.success)}</p>
    </Extra>
  );
}

/** The mini challenge of the day with its self-check criteria. */
export function FlowChallenge({ flow }: { flow: DeliveredLearningFlow }) {
  const { text, label } = useFlowText();
  if (!flow.miniChallenge) return null;
  return (
    <Extra summary={label('challenge')}>
      <p>{text(flow.miniChallenge.task)}</p>
      <ul className={list}>
        {flow.miniChallenge.criteria.map((criterion, index) => (
          <li key={index}>{text(criterion)}</li>
        ))}
      </ul>
      <details>
        <summary className="cursor-pointer font-medium">{label('example')}</summary>
        <p className="mt-2">{text(flow.miniChallenge.example)}</p>
      </details>
    </Extra>
  );
}

/**
 * Honest note about what this day's checks prove, and the end-of-block notice.
 * Quizzes and self-reviewed practice never claim verified mastery.
 */
export function FlowNotes({ flow, lessonId }: { flow: DeliveredLearningFlow; lessonId: string }) {
  const { ui, text, label } = useFlowText();
  return (
    <div
      id={`${lessonId}-flow-master`}
      className="grid gap-1.5 text-xs leading-5 text-muted-foreground"
    >
      <p>
        {flow.assessmentMode === 'local-only'
          ? lessonId.startsWith('backend-')
            ? localAssessment[ui]
            : localReview[ui]
          : label('threshold')}
      </p>
      {flow.nextLessonId === null && (
        <p>{flow.continuationNotice ? text(flow.continuationNotice) : label('end')}</p>
      )}
    </div>
  );
}
