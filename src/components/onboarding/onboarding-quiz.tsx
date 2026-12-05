'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Code } from 'lucide-react';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { courseDisplayName } from '@/lib/catalog-copy';
import {
  ONBOARDING_QUESTIONS,
  buildPlan,
  onboardingLocale,
  pickText,
  recommendCourse,
  saveOnboarding,
  selfLevel,
  type OnboardingAnswers,
  type OnboardingPlan,
} from '@/lib/onboarding';
import { DONT_KNOW } from '@/lib/placement';
import { contentLocaleFor, isInterfaceLocale } from '@/lib/locale';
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
import { OnboardingResult } from './onboarding-result';

/** Every onboarding screen has the same logo link above its card. */
function OnboardingShell({ children }: { children: ReactNode }) {
  return (
    <main className="onboarding">
      <Link href="/" className="public-brand">
        <span className="brand-icon">
          <Code size={20} strokeWidth={2.2} aria-hidden="true" />
        </span>
        Dev<span>Atlas</span>
      </Link>
      {children}
    </main>
  );
}

/**
 * Onboarding: preferences and experience, then an optional short
 * knowledge check, then a personal plan with a recommended course.
 */
export function OnboardingQuiz() {
  const language = useLearningStore((state) => state.language);
  const setPreferences = useLearningStore((state) => state.setPreferences);
  const chooseCourse = useLearningStore((state) => state.chooseCourse);
  const locale = onboardingLocale(language);
  const ui = UI[locale];
  const testUi = TEST_UI[locale];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>({});
  const [result, setResult] = useState<{
    plan: OnboardingPlan;
    assessment: OnboardingAssessment | null;
  } | null>(null);
  /** null = preferences; -1 = check intro; nonnegative = assessment question. */
  const [testIndex, setTestIndex] = useState<number | null>(null);
  const [testAnswers, setTestAnswers] = useState<Record<string, number>>({});
  const [courseChoice, setCourseChoice] = useState<string>();
  const [courseQuestions, setCourseQuestions] = useState<OnboardingCourseQuestion[] | null>(null);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const direction = onboardingAssessmentDirection(answers);
  const preferences =
    direction === 'frontend' || direction === 'mobile'
      ? ONBOARDING_QUESTIONS
      : ONBOARDING_QUESTIONS.filter(
          ({ id }) => id !== 'html' && id !== 'javascript' && id !== 'react',
        );
  const question = preferences[index];
  const suggestedCourse = recommendCourse({ ...answers, direction }).id;
  const course = COURSE_CATALOG.find(({ id }) => id === (courseChoice ?? suggestedCourse));
  const bank = courseQuestions ?? onboardingAssessmentQuestions(direction, answers.claimedLevel);

  function finish(assessment: OnboardingAssessment | null = null) {
    const currentAnswers = Object.fromEntries(
      preferences.map(({ id }) => [id, answers[id]]),
    ) as OnboardingAnswers;
    const plan = buildPlan({ ...currentAnswers, direction }, assessment ?? undefined, courseChoice ? course?.id : undefined);
    saveOnboarding(currentAnswers, plan);
    setTestIndex(null);
    setResult({ plan, assessment });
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
      const query = new URLSearchParams({ course: course.id, level: selfLevel(answers) });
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

  function choose(value: string) {
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    if (question.id === 'language' && isInterfaceLocale(value))
      setPreferences({ language: value, contentLanguage: contentLocaleFor(value) });
    if (index < preferences.length - 1) {
      setIndex(index + 1);
      return;
    }
    setTestIndex(-1);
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
        ? scoreCourseAssessment(course.id, course.prerequisite, selfLevel(answers), courseQuestions, nextAnswers)
        : scoreOnboardingAssessment(answers, nextAnswers),
    );
  }

  function restart() {
    setResult(null);
    setIndex(0);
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
        />
      </OnboardingShell>
    );
  }

  if (testIndex === -1) {
    const topic = ONBOARDING_QUESTIONS.find(({ id }) => id === 'direction')?.options.find(
      ({ value }) => value === direction,
    );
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
                setCourseQuestions(null);
                setTestAnswers({});
                setStartFailed(false);
              }}
            >
              <option value="">{testUi.directionOnly}</option>
              {COURSE_CATALOG.map(({ id }) => (
                <option key={id} value={id}>{courseDisplayName(id, locale)}</option>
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
                setTestAnswers({});
                setTestIndex(null);
                setCourseChoice(undefined);
                setCourseQuestions(null);
                setStartFailed(false);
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
        {index === 0 && (
          <>
            <h1>{ui.title}</h1>
            <p className="muted">{ui.subtitle}</p>
          </>
        )}
        <p className="eyebrow">
          {ui.step} {index + 1} {ui.of} {preferences.length}
        </p>
        <div className="onboarding-progress" aria-hidden="true">
          <span style={{ width: `${(index / preferences.length) * 100}%` }} />
        </div>
        <h2 id="onboarding-question">{pickText(question.question, locale)}</h2>
        <div className="answer-options">
          {question.options.map((option) => (
            <button
              key={option.value}
              className={
                'answer-option' + (answers[question.id] === option.value ? ' selected' : '')
              }
              onClick={() => choose(option.value)}
            >
              {pickText(option.label, locale)}
            </button>
          ))}
        </div>
        {index > 0 && (
          <button className="button subtle onboarding-back" onClick={() => setIndex(index - 1)}>
            <ArrowLeft size={16} /> {ui.back}
          </button>
        )}
      </section>
    </OnboardingShell>
  );
}
