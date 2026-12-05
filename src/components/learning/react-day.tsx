'use client';
import { FinalLink } from '@/components/projects/final-link';
import { REACT_TITLE } from '@/lib/projects/react-title';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ListChecks, LockKeyhole, Sparkles } from 'lucide-react';
import { useLearningStore } from '@/stores/learning-store';
import { COPY } from '@/lib/i18n';
import { awardedXP } from '@/lib/learning';
import type { LearningTopic } from '@/content/course';
import { localizedReactLessonTitle, translateReactLesson, type ReactLessonTranslations } from '@/lib/react-lesson-translations';
import { REACT_TOPICS, reactDayIndexProgress, type ReactDayIndex } from '@/lib/react-day-index';
import { lessonTranslationNotice } from '@/lib/learning-ui-copy';
import { DAY_COPY } from '@/components/courses/course-day-copy';
import { PracticeLock, PRACTICE_LOCK_COPY } from '@/components/courses/practice-lock';
import { usePracticeAccess } from '@/components/courses/use-practice-access';
import { useMembershipStatus } from '@/components/courses/use-membership-status';
import { isInterviewDay } from '@/lib/courses/strict-attempt';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { useAccount } from '@/components/account/account-provider';
import { BookmarkButton } from './bookmark-button';
import { PaidLessonFormat } from './paid-lesson-presentation';
const DAY_UI = {
  ru: {
    title: 'Время разобраться в React.',
    intro: 'Изучаем выбранный день, затем применяем в коде.',
    day: 'День',
    selectDay: 'Выбор дня',
    prepTitle: 'Подготовка к React',
    prepText:
      'Сначала пройдите HTML + CSS и два месяца JavaScript. Здесь понадобится Node.js и редактор. На каждом шаге изменяйте свой накопительный проект.',
    start: 'Начать день',
    apply: 'Применяем',
    study: 'Изучаем',
    steps: 'Шаг за шагом',
    previous: 'Используем результат дня',
    guide: 'React · официальное руководство',
    practice: 'Практика этого дня',
    tests: 'Тесты и интервью',
    next: 'Следующий день',
  },
  en: {
    title: 'Time to understand React.',
    intro: 'Study the selected day, then apply it in code.',
    day: 'Day',
    selectDay: 'Select day',
    prepTitle: 'Getting ready for React',
    prepText:
      'Complete HTML + CSS and two months of JavaScript first. You will need Node.js and a code editor. Continue building on your project each day.',
    start: 'Start day',
    apply: 'Apply it',
    study: 'Learning',
    steps: 'Step by step',
    previous: 'Use the result from day',
    guide: 'React · official guide',
    practice: 'Practice for this day',
    tests: 'Tests and interview',
    next: 'Next day',
  },
  tg: {
    title: 'Вақти омӯхтани React расид.',
    intro: 'Мавзӯи рӯзи интихобшударо меомӯзем ва баъд дар код истифода мебарем.',
    day: 'Рӯз',
    selectDay: 'Интихоби рӯз',
    prepTitle: 'Омодагӣ ба React',
    prepText:
      'Аввал HTML + CSS ва ду моҳи JavaScript-ро гузаред. Node.js ва муҳаррири код лозим мешаванд. Ҳар рӯз лоиҳаи худро такмил диҳед.',
    start: 'Оғози рӯзи',
    apply: 'Амалия',
    study: 'Омӯзиш',
    steps: 'Қадам ба қадам',
    previous: 'Аз натиҷаи рӯзи гузашта истифода баред:',
    guide: 'React · дастури расмӣ',
    practice: 'Машқи ҳамин рӯз',
    tests: 'Санҷиш ва мусоҳиба',
    next: 'Рӯзи баъдӣ',
  },
  es: {
    title: 'Hora de entender React.',
    intro: 'Estudia el día elegido y luego aplícalo en código.',
    day: 'Día',
    selectDay: 'Elegir día',
    prepTitle: 'Preparación para React',
    prepText:
      'Antes completa HTML + CSS y dos meses de JavaScript. Necesitarás Node.js y un editor de código. Cada día sigue mejorando tu proyecto.',
    start: 'Empezar el día',
    apply: 'Aplícalo',
    study: 'Estudio',
    steps: 'Paso a paso',
    previous: 'Usa el resultado del día',
    guide: 'React · guía oficial',
    practice: 'Práctica de este día',
    tests: 'Pruebas y entrevista',
    next: 'Día siguiente',
  },
};

type ReactDayContent = { topics: LearningTopic[]; translations: ReactLessonTranslations };

export function ReactDay({
  requestedDay,
  requestedMonth,
  initialPractice = false,
  plan,
  initial,
}: {
  requestedDay?: number;
  requestedMonth?: number;
  initialPractice?: boolean;
  plan: [ReactDayIndex[], ReactDayIndex[]];
  initial?: ReactDayContent;
}) {
  const state = useLearningStore(),
    copy = COPY[state.language],
    labels = DAY_UI[state.language as keyof typeof DAY_UI] || DAY_UI.en;
  const account = useAccount();
  const { active: presentationAllowed } = useMembershipStatus();
  const [tab, setTab] = useState<'learn' | 'practice'>(initialPractice ? 'practice' : 'learn');
  const practiceTab = useRef<HTMLButtonElement>(null);
  const practiceAccess = usePracticeAccess();
  const flow = DAY_COPY[state.language];
  const ui = LEARNING_UI_COPY[state.language];
  const month = requestedMonth || (state.activeMonth === 2 ? 2 : 1);
  // Never invent a selected day on first course entry; plan selection is authoritative.
  const stored = state.drafts['react-selected-day']?.split(':').map(Number);
  const remembered =
    stored?.[0] === month && Number.isInteger(stored[1]) && stored[1] >= 0 && stored[1] <= 30
      ? stored[1]
      : undefined;
  const days = reactDayIndexProgress(
    month,
    plan[month - 1],
    state.completedTopics,
    state.completedPractice,
    state.confirmedDays,
    state.daySubmissions,
  );
  const rememberedAvailable = days.find((item) => item.day === remembered);
  const day =
    requestedDay ??
    rememberedAvailable?.day ??
    days.find((item) => item.status === 'current')?.day ??
    (days.every((item) => item.status === 'done') ? days.at(-1)?.day : 1) ??
    1;
  const entry = days.find((item) => item.day === day);
  const monthOneBlocker =
    month === 2
      ? plan[0].find((item) => !state.confirmedDays.includes(`1:${item.day}`))
      : undefined;
  const blocker =
    monthOneBlocker ??
    days.find((item) => item.day < day && !state.confirmedDays.includes(`${month}:${item.day}`));
  const learned = REACT_TOPICS.filter((topic) => state.completedTopics.includes(topic.id)).length;
  const requestKey = `${month}:${day}`;
  const [loaded, setLoaded] = useState<{ key: string; content: ReactDayContent } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const content = initial ?? (loaded?.key === requestKey ? loaded.content : undefined);
  const topics = content?.topics;
  const translations = content?.translations;
  const topicTitle = (topic: LearningTopic) => localizedReactLessonTitle(translations, topic, state.language);
  const translate = (text: string) => translateReactLesson(translations, text, state.contentLanguage);
  const shouldLoad = state.ready && Boolean(entry) && !blocker && !content;
  useEffect(() => {
    if (!shouldLoad) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
    fetch(`/api/courses/react/day?month=${month}&day=${day}`, { signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('React day failed');
        const payload: ReactDayContent = await response.json();
        if (controller.signal.aborted) return;
        setLoaded({ key: requestKey, content: payload });
        setFailed(null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(requestKey);
      });
    return () => controller.abort();
  }, [day, month, requestKey, retry, shouldLoad]);
  const saveDraft = state.saveDraft,
    setPreferences = state.setPreferences;
  useEffect(() => {
    if (!state.ready) return;
    if (!blocker && day !== undefined && state.drafts['react-selected-day'] !== `${month}:${day}`)
      saveDraft('react-selected-day', `${month}:${day}`);
    if (state.activeMonth !== month) setPreferences({ activeMonth: month });
  }, [blocker, day, month, state.ready, state.drafts, state.activeMonth, saveDraft, setPreferences]);
  function selectTab(next: 'learn' | 'practice') {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === 'practice') url.searchParams.set('view', 'practice');
    else url.searchParams.delete('view');
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }
  return (
    <div className="dashboard">
      <Link className="back-link w-fit" href={`/plan/${month}${day > 0 ? `#react-day-${day}` : ''}`} transitionTypes={['nav-back']}>
        <ArrowLeft size={16} aria-hidden="true" />
        {copy.plan}
      </Link>
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">
            React · {copy.month} {month}
            {day === undefined ? '' : ' · ' + labels.day + ' ' + day}
          </span>
          <h1>{labels.title}</h1>
          <p>
            {account.profile?.displayName ? account.profile.displayName + ', ' : ''}
            {labels.intro}
          </p>
        </div>
      </div>
      <div className="react-day-content">
        {lessonTranslationNotice(state.language) && (
          <p role="note">{lessonTranslationNotice(state.language)}</p>
        )}
        {day === undefined ? (
          <article className="panel course-lesson">
            <h2>{labels.selectDay}</h2>
            <p>{labels.intro}</p>
            <Link className="button primary" href={`/plan/${month}`}>
              {copy.plan}
              <ArrowRight size={16} />
            </Link>
          </article>
        ) : day === 0 ? (
          <article className="panel course-lesson">
            <h2>{labels.prepTitle}</h2>
            <p>{labels.prepText}</p>
            <Link className="button primary" href={`/plan/${month}`}>
              {copy.plan} <ArrowRight size={16} />
            </Link>
          </article>
        ) : blocker ? (
          <article className="panel course-lesson">
            <p role="alert">{flow.blocked(blocker.day)}</p>
            <Link
              className="button primary"
              prefetch={false}
              href={`/home?month=${monthOneBlocker ? 1 : month}&day=${blocker.day}`}
            >
              {ui.day} {blocker.day}
            </Link>
          </article>
        ) : entry && !topics ? (
          failed === requestKey ? (
            <section className="panel course-lesson" role="alert">
              <p>{ui.courseUnavailable}</p>
              <button
                className="button subtle"
                type="button"
                onClick={() => {
                  setFailed(null);
                  setRetry((value) => value + 1);
                }}
              >
                {ui.retry}
              </button>
            </section>
          ) : (
            <p role="status">{copy.loading}</p>
          )
        ) : entry && topics ? (
          <>
            <div className="section-heading flex-wrap">
              <h2>
                {labels.day} {day} · {entry.practiceOnly ? entry.title : topics.map(topicTitle).join(' · ')}
              </h2>
              <div className="flex items-center gap-2">
                <span className="badge">{entry.practiceOnly ? labels.apply : labels.study}</span>
                <BookmarkButton target={{ courseId: 'react', month, day }} title={entry.title} />
              </div>
            </div>
            {isInterviewDay(day) && !state.confirmedDays.includes(`${month}:${day}`) && (
              <p role="status" className="rounded-xl border border-border bg-primary-soft p-4">
                {flow.notice}
              </p>
            )}
            <div
              role="group"
              aria-label={copy.home}
              className="grid scroll-mt-24 grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted p-1"
            >
              <button
                type="button"
                className={`button ${tab === 'learn' ? 'primary' : 'subtle'}`}
                aria-pressed={tab === 'learn'}
                onClick={() => selectTab('learn')}
              >
                {copy.learn}
              </button>
              <button
                type="button"
                ref={practiceTab}
                className={`button ${tab === 'practice' ? 'primary' : 'subtle'}`}
                aria-pressed={tab === 'practice'}
                title={
                  practiceAccess === 'locked' ? PRACTICE_LOCK_COPY[state.language].title : undefined
                }
                onClick={() => selectTab('practice')}
              >
                {practiceAccess === 'locked' && <LockKeyhole size={16} aria-hidden="true" />}
                {copy.practice}
              </button>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              {tab === 'learn' ? flow.learn : flow.practice}
            </p>
            {tab === 'practice' &&
              (practiceAccess === 'open' ? (
                <div className="grid gap-2">
                  {topics.map((topic) => (
                    <Link
                      className="button subtle h-auto! min-h-11 w-fit max-w-full py-2!"
                      key={topic.id}
                      prefetch={false}
                      href={`/practice?month=${month}&topic=${topic.id}&day=${day}`}
                    >
                      <span className="min-w-0 whitespace-normal text-start [overflow-wrap:anywhere]">{topicTitle(topic)}</span>
                      <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : (
                <PracticeLock access={practiceAccess} />
              ))}
            {tab === 'learn' &&
              topics.map((topic) => (
                <article className="panel course-lesson" key={topic.id}>
                  <h2>{topicTitle(topic)}</h2>
                  <PaidLessonFormat
                    allowed={presentationAllowed}
                    source={{ course: 'react', lesson: topic.id, lang: state.contentLanguage }}
                    language={state.language}
                    headingLevel={3}
                  >
                    {topic.explanation.map((part, index) => (
                      <section className="day-explanation" key={index}>
                        <h3>{translate(part.title)}</h3>
                        <p className="preserve-lines">{translate(part.text)}</p>
                      </section>
                    ))}
                    {topic.code[0] && (
                      <pre tabIndex={0}>
                        <code>{topic.code[0]}</code>
                      </pre>
                    )}
                    <aside className="lesson-connections">
                      <h3>{labels.steps}</h3>
                      <ol>
                        {topic.flow.map((step, index) => (
                          <li key={index}>{translate(step)}</li>
                        ))}
                      </ol>
                    </aside>
                  </PaidLessonFormat>
                  <p className="source-line">
                    <a href="https://react.dev/learn" target="_blank" rel="noreferrer">
                      {labels.guide}
                    </a>
                  </p>
                  <div className="button-row">
                    <button
                      className="button subtle"
                      disabled={state.completedTopics.includes(topic.id)}
                      onClick={() => state.completeTopic(topic.id)}
                    >
                      {state.completedTopics.includes(topic.id) ? copy.completed : copy.markLearned}
                    </button>
                  </div>
                </article>
              ))}
            <div className="flex flex-wrap gap-2">
              {tab === 'learn' && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    selectTab('practice');
                    practiceTab.current?.focus({ preventScroll: true });
                    practiceTab.current?.parentElement?.scrollIntoView({ block: 'start' });
                  }}
                >
                  {ui.dayPractice}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
              <Link
                className={`button ${tab === 'practice' ? 'primary' : 'subtle'}`}
                prefetch={false}
                href={`/answers?month=${month}&day=${day}`}
                transitionTypes={['nav-forward']}
              >
                {ui.answersInterview}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : null}
      </div>
      {(day === 30 || (month === 2 && day === 15)) && <FinalLink courseId="react" title={REACT_TITLE} />}
      <div className="stats-grid">
        <div className="stat">
          <BookOpen size={19} aria-hidden="true" />
          <span>{copy.progress}</span>
          <strong>
            {learned}
            <small> / {REACT_TOPICS.length}</small>
          </strong>
        </div>
        <div className="stat">
          <ListChecks size={19} aria-hidden="true" />
          <span>{copy.readCount}</span>
          <strong>{state.studied.length}</strong>
        </div>
        <div className="stat">
          <Sparkles size={19} aria-hidden="true" />
          <span>{copy.totalXP}</span>
          <strong>
            {awardedXP(state.awards)}
            <small> XP</small>
          </strong>
        </div>
      </div>
    </div>
  );
}
