'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Copy, Layers, Code2, Search } from 'lucide-react';
import type { LearningTopic } from '@/content/course';
import type { PracticeExercise } from '@/content/practice';
import { localizedReactLessonTitle, translateReactLesson, type ReactLessonTranslations } from '@/lib/react-lesson-translations';
import type { ContentLocale } from '@/lib/locale';
import { createProjectPrompt } from '@/app/practice/actions';
import { useLearningStore } from '@/stores/learning-store';
import { COPY } from '@/lib/i18n';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { PracticeLock } from '@/components/courses/practice-lock';
import { usePracticeAccess } from '@/components/courses/use-practice-access';
import { PageHeading } from './page-heading';
import { PracticeWorkspace } from './practice-workspace';
const SourcePractice = dynamic(() =>
  import('./source-practice').then((module) => module.SourcePractice),
);
type PracticeHubProps = {
  initialMonth?: number;
  topic?: Pick<LearningTopic, 'id' | 'month' | 'titleRu' | 'title'>;
  topicIndex: Pick<LearningTopic, 'id' | 'month' | 'titleRu' | 'title'>[];
  translations: ReactLessonTranslations;
  functionLabs: PracticeExercise[];
  exercises?: Record<ContentLocale, PracticeExercise[]>;
  initialDay?: number;
  reviewDay?: number;
};

export function PracticeHub(props: PracticeHubProps) {
  const access = usePracticeAccess();
  const language = useLearningStore((state) => state.language);
  const activeMonth = useLearningStore((state) => state.activeMonth);
  const copy = COPY[language];
  const ui = LEARNING_UI_COPY[language];
  const { initialDay, initialMonth, reviewDay, topic } = props;
  const month = topic?.month ?? initialMonth ?? (activeMonth === 2 ? 2 : 1);
  const lessonHref = topic
    ? `/lesson/${topic.id}${reviewDay ? `?reviewDay=${reviewDay}` : ''}`
    : undefined;
  return (
    <>
      <PageHeading
        title={copy.practice}
        back={initialDay ? `/home?month=${month}&day=${initialDay}&view=practice` : (lessonHref ?? `/plan/${month}`)}
        backLabel={initialDay ? `${ui.day} ${initialDay}` : (lessonHref ? copy.lesson : copy.plan)}
        subtitle={`${copy.month} ${month}${initialDay ? ` · ${ui.day} ${initialDay}` : ''}`}
      />
      {access === 'open' ? (
        <PracticeHubContent {...props} month={month} lessonHref={lessonHref} />
      ) : (
        <PracticeLock access={access} />
      )}
    </>
  );
}

function PracticeHubContent({ month, lessonHref, topic, topicIndex, initialDay, translations, functionLabs, exercises: exerciseVariants }: PracticeHubProps & { month: number; lessonHref?: string }) {
  const router = useRouter();
  const state = useLearningStore();
  const copy = COPY[state.language];
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('topics');
  const [prompt, setPrompt] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [promptError, setPromptError] = useState(false);
  const [creatingPrompt, startPrompt] = useTransition();
  const exerciseTarget = useRef<HTMLDivElement>(null);
  const topicId = topic?.id;
  useEffect(() => {
    if (!topicId) return;
    const frame = requestAnimationFrame(() => {
      exerciseTarget.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [topicId]);
  const exercises = exerciseVariants?.[state.contentLanguage] ?? [];
  const selectedExercise = exercises[exerciseIndex];
  const topicTitle = (item: PracticeHubProps['topicIndex'][number]) =>
    localizedReactLessonTitle(translations, item, state.language);
  const translate = (text: string) => translateReactLesson(translations, text, state.contentLanguage);
  const topics = topicIndex.filter(
    (item) =>
      item.month === month &&
      topicTitle(item).toLowerCase().includes(query.toLowerCase()),
  );
  function openTopic(targetMonth: number, id?: string) {
    const query = new URLSearchParams({ course: 'react', month: String(targetMonth) });
    if (id) query.set('topic', id);
    if (initialDay && targetMonth === month) query.set('day', String(initialDay));
    router.push('/practice?' + query.toString());
  }
  function changeMonth(value: number) {
    state.setPreferences({ activeMonth: value });
    setExerciseIndex(0);
    setSelected([]);
    setPrompt('');
    setTab('topics');
    openTopic(value);
  }
  function selectTopic(id: string) {
    setExerciseIndex(0);
    setTab('topics');
    openTopic(month, id);
  }
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setCopyError('');
    } catch {
      setCopyError(copy.copyManually);
    }
  }
  return (
    <>
      <div className="month-tabs">
        {[1, 2].map((value) => (
          <button
            className={value === month ? 'active' : ''}
            aria-pressed={value === month}
            key={value}
            onClick={() => changeMonth(value)}
          >
            {copy.month} {value}
          </button>
        ))}
      </div>
      <div className="tabs" role="tablist" aria-label={copy.practice}>
        <button role="tab" aria-selected={tab === 'topics'} onClick={() => setTab('topics')}>
          <Code2 size={17} />
          {copy.topics}
        </button>
        <button role="tab" aria-selected={tab === 'project'} onClick={() => setTab('project')}>
          <Layers size={17} />
          {copy.project}
        </button>
        {month === 1 && (
          <button
            role="tab"
            aria-selected={tab === 'functions'}
            onClick={() => {
              setTab('functions');
              setExerciseIndex(0);
            }}
          >
            {copy.functionTests}
          </button>
        )}
        {month === 2 && (
          <button role="tab" aria-selected={tab === 'source'} onClick={() => setTab('source')}>
            {copy.codeFromHtml}
          </button>
        )}
      </div>
      {tab === 'source' && month === 2 && <SourcePractice />}
      {tab === 'functions' && month === 1 && (
        <>
          <div className="exercise-tabs">
            {functionLabs.map((exercise, index) => (
              <button
                key={exercise.id}
                className={index === exerciseIndex ? 'active' : ''}
                onClick={() => setExerciseIndex(index)}
              >
                {index + 1}. {translate(exercise.title)}
              </button>
            ))}
          </div>
          <PracticeWorkspace
            key={functionLabs[exerciseIndex].id}
            exercise={functionLabs[exerciseIndex]}
            translations={translations}
          />
        </>
      )}
      {tab === 'topics' &&
        (topic ? (
          <>
            <div className="section-heading flex-wrap">
              <h2>{topicTitle(topic)}</h2>
              <div className="flex flex-wrap items-center gap-2">
                {initialDay && lessonHref && (
                  <Link className="text-link" prefetch={false} href={lessonHref}>
                    {copy.openLesson}
                  </Link>
                )}
                <button className="text-button" onClick={() => openTopic(month)}>
                  {copy.selectTopic}
                </button>
              </div>
            </div>
            <div className="exercise-tabs">
              {exercises.map((exercise, index) => (
                <button
                  key={exercise.id}
                  className={index === exerciseIndex ? 'active' : ''}
                  onClick={() => setExerciseIndex(index)}
                >
                  {state.completedPractice.includes(exercise.id) ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                  {translate(exercise.title)}
                </button>
              ))}
            </div>
            {selectedExercise && (
              <div ref={exerciseTarget} className="scroll-mt-24">
                <PracticeWorkspace
                  key={selectedExercise.id}
                  exercise={selectedExercise}
                  translations={translations}
                />
              </div>
            )}
          </>
        ) : (
          <section className="panel">
            <div className="search-field">
              <Search size={17} />
              <input
                aria-label={copy.search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.search}
              />
            </div>
            <div className="topic-grid">
              {topics.map((item) => (
                <button className="topic-card" key={item.id} onClick={() => selectTopic(item.id)}>
                  <Code2 size={20} />
                  <strong>{topicTitle(item)}</strong>
                  <span>
                    {copy.practiceCount}
                    <ArrowRight size={16} />
                  </span>
                </button>
              ))}
            </div>
            {!topics.length && <p role="status">{copy.empty}</p>}
          </section>
        ))}
      {tab === 'project' && (
        <>
          <section className="panel">
            <div className="section-heading">
              <div>
                <h2>{copy.project}</h2>
                <p>{copy.selectFive}</p>
              </div>
              <span className="badge">{selected.length} / 5</span>
            </div>
            <div className="topic-picks">
              {topics.map((item) => (
                <label key={item.id}>
                  <input
                    type="checkbox"
                    disabled={creatingPrompt || (selected.length === 5 && !selected.includes(item.id))}
                    checked={selected.includes(item.id)}
                    onChange={(event) => {
                      setSelected(
                        event.target.checked
                          ? [...selected, item.id]
                          : selected.filter((id) => id !== item.id),
                      );
                      setPrompt('');
                      setCopied(false);
                      setPromptError(false);
                    }}
                  />
                  {topicTitle(item)}
                </label>
              ))}
            </div>
            <button
              className="button primary"
              disabled={selected.length === 0 || creatingPrompt}
              onClick={() => startPrompt(async () => {
                setCopied(false);
                setPromptError(false);
                try {
                  setPrompt(await createProjectPrompt(selected, state.language));
                } catch {
                  setPromptError(true);
                }
              })}
            >
              {creatingPrompt ? copy.loading : copy.generate}
              <ArrowRight size={17} />
            </button>
            {promptError && <p role="alert">{LEARNING_UI_COPY[state.language].courseUnavailable}</p>}
          </section>
          {prompt && (
            <section className="panel">
              <div className="section-heading">
                <h2>{copy.prompt}</h2>
                <button className="button subtle" onClick={copyPrompt}>
                  <Copy size={16} />
                  {copied ? copy.copied : copy.copy}
                </button>
              </div>
              <textarea
                className="prompt-output"
                aria-label={copy.prompt}
                readOnly
                value={prompt}
                rows={18}
              />
              {copyError && <p role="alert">{copyError}</p>}
            </section>
          )}
        </>
      )}
    </>
  );
}
