'use client';
import type { LearningQuestion } from '@/content/course';
import { COPY } from '@/lib/i18n';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { translateReactLesson, type ReactLessonTranslations } from '@/lib/react-lesson-translations';
import { useLearningStore } from '@/stores/learning-store';
import { useAppStore } from '@/stores/app-store';

function safeHttpsUrl(value: string): URL | null {
  if (!value.startsWith('https://')) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

export function QuestionAnswer({
  question,
  translations,
}: {
  question: LearningQuestion;
  translations?: ReactLessonTranslations;
}) {
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const copy = COPY[language];
  const setTutorQuestion = useAppStore((state) => state.setTutorQuestion);
  const setTutorDrawerOpen = useAppStore((state) => state.setTutorDrawerOpen);
  const sourceUrl = safeHttpsUrl(question.source);
  const translate = (text: string, field?: string) =>
    translateReactLesson(translations, text, contentLanguage, field);
  return (
    <div className="answer-content" lang={contentLanguage}>
      <p>{translate(question.answer)}</p>
      {question.explanation && question.explanation !== question.answer && (
        <p className="muted">{translate(question.explanation, question.id + '.explanation')}</p>
      )}
      {question.code.map((code, index) => (
        <details className="code-detail" key={index}>
          <summary lang={language}>{copy.code}</summary>
          <pre tabIndex={0}>
            <code>{code}</code>
          </pre>
        </details>
      ))}
      <span className="source-label" lang={language}>
        {copy.source}:{' '}
        {sourceUrl ? (
          <a href={sourceUrl.href} target="_blank" rel="noopener noreferrer">
            {sourceUrl.hostname}
          </a>
        ) : (
          question.source
        )}{' '}
        · {question.sourceId}
      </span>
      <button
        className="button subtle"
        lang={language}
        onClick={() => {
          setTutorQuestion({ id: question.id, text: translate(question.question, question.id + '.question') });
          setTutorDrawerOpen(true);
        }}
      >
        {LEARNING_UI_COPY[language].tutorDeep}
      </button>
    </div>
  );
}
