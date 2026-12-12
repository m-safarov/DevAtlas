'use client';

import { PublicToolbar } from '@/components/layout/public-toolbar';
import { useAccount } from '@/components/account/account-provider';
import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { courseDisplayName } from '@/lib/catalog-copy';
import {
  ONBOARDING_QUESTIONS,
  buildPlan,
  onboardingLocale,
  pickText,
  recommendCourse,
  saveOnboarding,
  type OnboardingAnswers,
  type OnboardingPlan,
} from '@/lib/onboarding';
import { DONT_KNOW } from '@/lib/placement';
import {
  onboardingAssessmentDirection,
  onboardingAssessmentQuestions,
  scoreCourseAssessment,
  scoreOnboardingAssessment,
  UNSURE_OPTION,
  type OnboardingAssessment,
} from '@/lib/onboarding-assessment';
import type { OnboardingCourseQuestion } from '@/lib/onboarding-course-assessment-types';
import { useLearningStore } from '@/stores/learning-store';
import { TEST_UI, UI } from './onboarding-copy';
import type { PlacementLevel } from '@/lib/placement-types';
import { OnboardingResult } from './onboarding-result';

/** Every onboarding screen has the same logo link above its card. */
function OnboardingShell({ children }: { children: ReactNode }) {
  return (
    <main className="onboarding">
      <PublicToolbar />
      {children}
    </main>
  );
}

const directionQuestion = ONBOARDING_QUESTIONS.find(({ id }) => id === 'direction')!;
const levelQuestion = ONBOARDING_QUESTIONS.find(({ id }) => id === 'claimedLevel')!;
const preferenceQuestions = ONBOARDING_QUESTIONS.filter(
  ({ id }) =>
    id === 'minutes' || id === 'days' || id === 'device' || id === 'deadline' || id === 'interview',
);

/** Pick a direction and course before the check. Scheduling is optional after the result. */
export function OnboardingQuiz() {
  const { user } = useAccount();
  return <OnboardingSession key={user?.id ?? 'guest'} userId={user?.id ?? null} />;
}

function OnboardingSession({ userId }: { userId: string | null }) {
  const language = useLearningStore((state) => state.language);
  const chooseCourse = useLearningStore((state) => state.chooseCourse);
  const locale = onboardingLocale(language);
  const ui = UI[locale];
  const testUi = TEST_UI[locale];
  const [answers, setAnswers] = useState<OnboardingAnswers>({});
  const [result, setResult] = useState<{
    plan: OnboardingPlan;
    assessment: OnboardingAssessment | null;
  } | null>(null);
  /** null = direction; -1 = course selection; nonnegative = current question. */
  const [testIndex, setTestIndex] = useState<number | null>(null);
  const [testAnswers, setTestAnswers] = useState<Record<string, number>>({});
  const [courseChoice, setCourseChoice] = useState<string>();
  const [courseQuestions, setCourseQuestions] = useState<OnboardingCourseQuestion[] | null>(null);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const direction = onboardingAssessmentDirection(answers);
  const suggestedCourse = recommendCourse({ ...answers, direction }).id;
  const course = COURSE_CATALOG.find(({ id }) => id === (courseChoice ?? suggestedCourse));
  const assessmentLevel = (answers.claimedLevel ?? 'beginner') as PlacementLevel;
  const bank = courseQuestions ?? onboardingAssessmentQuestions(direction, assessmentLevel);

  function savePlan(currentAnswers: OnboardingAnswers, assessment: OnboardingAssessment | null) {
    const plan = buildPlan({ ...currentAnswers, direction }, assessment ?? undefined, course?.id);
    saveOnboarding(userId, plan);
    setResult({ plan, assessment });
  }

  function finish(assessment: OnboardingAssessment | null = null) {
    savePlan(answers, assessment);
    setTestIndex(null);
  }

  function updateAssessment() {
    setCourseQuestions(null);
    setTestAnswers({});
    setStartFailed(false);
  }

  async function startTest() {
    if (!course) {
      setTestIndex(0);
      return;
    }
    if (courseQuestions) {
      setTestIndex(0);
      return;
    }
    setStarting(true);
    setStartFailed(false);
    try {
      const query = new URLSearchParams({ course: course.id, level: assessmentLevel });
      const response = await fetch('/api/onboarding/assessment?' + query, {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Course questions unavailable');
      const { questions } = (await response.json()) as { questions: OnboardingCourseQuestion[] };
      if (!Array.isArray(questions) || questions.length < 5 || questions.length > 6) {
        throw new Error('Incomplete course question set');
      }
      setCourseQuestions(questions);
      setTestIndex(0);
    } catch {
      setStartFailed(true);
    } finally {
      setStarting(false);
    }
  }

  function answerTest(option: number) {
    if (testIndex === null || testIndex < 0) return;
    const nextAnswers = { ...testAnswers, [bank[testIndex].id]: option };
    setTestAnswers(nextAnswers);
    if (testIndex < bank.length - 1) {
      setTestIndex(testIndex + 1);
      return;
    }
    finish(
      course && courseQuestions
        ? scoreCourseAssessment(
            course.id,
            course.prerequisite,
            assessmentLevel,
            courseQuestions,
            nextAnswers,
          )
        : scoreOnboardingAssessment(answers, nextAnswers),
    );
  }

  function restart() {
    setResult(null);
    setAnswers({});
    setTestAnswers({});
    setTestIndex(null);
    setCourseChoice(undefined);
    setCourseQuestions(null);
    setStartFailed(false);
  }

  if (result) {
    return (
      <OnboardingShell>
        <OnboardingResult
          plan={result.plan}
          review={result.assessment?.review}
          assessedCourse={result.assessment?.assessedCourseId}
          locale={locale}
          onChooseCourse={chooseCourse}
          onRestart={restart}
          preferences={
            <details className="min-w-0 rounded-xl border border-border p-3">
              <summary className="cursor-pointer font-semibold">{ui.preferences}</summary>
              <div className="mt-3 grid gap-3">
                {preferenceQuestions.map(({ id, question, options }) => (
                  <label key={id} className="grid min-w-0 gap-2">
                    {pickText(question, locale)}
                    <select
                      className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-card px-3 text-foreground"
                      value={answers[id] ?? ''}
                      onChange={(event) => {
                        const next = { ...answers, [id]: event.target.value };
                        setAnswers(next);
                        savePlan(next, result.assessment);
                      }}
                    >
                      <option value="">{ui.useDefault}</option>
                      {options.map(({ value, label }) => (
                        <option key={value} value={value}>
                          {pickText(label, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </details>
          }
        />
      </OnboardingShell>
    );
  }

  if (testIndex === -1) {
    const topic = directionQuestion.options.find(({ value }) => value === direction);
    return (
      <OnboardingShell>
        <section className="panel onboarding-card" aria-labelledby="placement-title">
          <h1 id="placement-title">{testUi.title}</h1>
          {topic && <p className="eyebrow">{pickText(topic.label, locale)}</p>}
          <p>{testUi.intro}</p>
          <label className="grid min-w-0 gap-2">
            {testUi.chooseCourse}
            <select
              className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-card px-3 text-foreground"
              value={course?.id ?? ''}
              disabled={starting}
              onChange={(event) => {
                setCourseChoice(event.target.value);
                updateAssessment();
              }}
            >
              <option value="">{testUi.directionOnly}</option>
              {COURSE_CATALOG.map(({ id }) => (
                <option key={id} value={id}>
                  {courseDisplayName(id, locale)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-2">
            {testUi.difficulty}
            <select
              className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-card px-3 text-foreground"
              value={assessmentLevel}
              disabled={starting}
              onChange={(event) => {
                setAnswers({ ...answers, claimedLevel: event.target.value });
                updateAssessment();
              }}
            >
              {levelQuestion.options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {pickText(label, locale)}
                </option>
              ))}
            </select>
          </label>
          {startFailed && <p role="alert">{testUi.loadError}</p>}
          <div className="button-row">
            <button className="button primary" disabled={starting} onClick={startTest}>
              {starting ? testUi.loading : testUi.start} <ArrowRight size={16} />
            </button>
            <button className="button subtle" disabled={starting} onClick={() => finish()}>
              {testUi.skip}
            </button>
            <button
              className="button subtle"
              disabled={starting}
              onClick={() => {
                updateAssessment();
                setTestIndex(null);
                setCourseChoice(undefined);
              }}
            >
              <ArrowLeft size={16} /> {ui.back}
            </button>
          </div>
        </section>
      </OnboardingShell>
    );
  }

  if (testIndex !== null) {
    const item = bank[testIndex];
    return (
      <OnboardingShell>
        <section className="panel onboarding-card" aria-labelledby="placement-question">
          <p className="eyebrow">
            {testUi.title} · {testUi.step} {testIndex + 1} {testUi.of} {bank.length}
          </p>
          <div className="onboarding-progress" aria-hidden="true">
            <span style={{ width: `${(testIndex / bank.length) * 100}%` }} />
          </div>
          <h2 id="placement-question">{pickText(item.question, locale)}</h2>
          {item.code && (
            <pre className="placement-code" tabIndex={0}>
              <code>{item.code}</code>
            </pre>
          )}
          <div className="answer-options">
            {item.options.map((option, optionIndex) => (
              <button
                key={optionIndex}
                className={
                  'answer-option' + (testAnswers[item.id] === optionIndex ? ' selected' : '')
                }
                onClick={() => answerTest(optionIndex)}
              >
                {pickText(option, locale)}
              </button>
            ))}
            <button
              className={
                'answer-option dont-know' +
                (testAnswers[item.id] === UNSURE_OPTION ? ' selected' : '')
              }
              onClick={() => answerTest(UNSURE_OPTION)}
            >
              {pickText(DONT_KNOW, locale)}
            </button>
          </div>
          <button
            className="button subtle onboarding-back"
            onClick={() => setTestIndex(testIndex - 1)}
          >
            <ArrowLeft size={16} /> {ui.back}
          </button>
        </section>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell>
      <section className="panel onboarding-card" aria-labelledby="onboarding-question">
        <h1>{ui.title}</h1>
        <p className="muted">{ui.subtitle}</p>
        <h2 id="onboarding-question">{pickText(directionQuestion.question, locale)}</h2>
        <div className="answer-options">
          {directionQuestion.options.map(({ value, label }) => (
            <button
              type="button"
              key={value}
              className={'answer-option' + (answers.direction === value ? ' selected' : '')}
              onClick={() => {
                setAnswers({ ...answers, direction: value });
                setTestIndex(-1);
              }}
            >
              {pickText(label, locale)}
            </button>
          ))}
        </div>
      </section>
    </OnboardingShell>
  );
}
