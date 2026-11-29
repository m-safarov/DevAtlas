'use server';

import { getTopic, type LearningTopic } from '@/content/course';
import { courseAccessTier } from '@/lib/courses/access';
import { isInterfaceLocale, type InterfaceLocale } from '@/lib/locale';

export async function createProjectPrompt(ids: string[], language: InterfaceLocale) {
  if (courseAccessTier('react') !== 'starter' || !isInterfaceLocale(language) ||
      !Array.isArray(ids) || ids.length < 1 || ids.length > 5 ||
      ids.some((id) => typeof id !== 'string' || id.length > 64))
    throw new Error('Choose 1–5 React topics from one month.');
  const topics = ids
    .map((id) => getTopic(id))
    .filter((topic): topic is LearningTopic => Boolean(topic && topic.month <= 2));
  if (
    topics.length !== ids.length ||
    new Set(topics.map((topic) => topic.month)).size !== 1
  )
    throw new Error('Choose 1–5 topics from one month.');
  const month = topics[0].month;
  const names = topics.map((topic) => topic.titleRu);
  const requirements = topics.map(
    (topic, index) =>
      index +
      1 +
      '. ' +
      topic.titleRu +
      ': ' +
      (topic.flow.join(' → ') || topic.explanation[0]?.text),
  );
  const rules =
    month === 1
      ? 'React + TypeScript. Локальный useState, props и именованные handler. Общий state поднимай в ближайший parent. Без Redux, Zustand, Jotai, Context и Next.js.'
      : month === 2
        ? 'React + TypeScript. Используй только выбранный менеджер состояния, если он есть среди тем. Не добавляй другие менеджеры и Next.js.'
        : 'Next.js + TypeScript. Server/Client и API используй только если они нужны для выбранных тем.';
  return [
    language === 'ru'
      ? 'Спроектируй понятный адаптивный интерфейс учебного проекта.'
      : 'Design a clear, responsive interface for a learning project.',
    'Темы: ' + names.join(', ') + '. Месяц ' + month + '.',
    rules,
    'Сценарии, которые дизайн обязан показать:',
    ...requirements,
    'Для каждой выбранной темы: отдельный видимый сценарий, начальное состояние, действие пользователя и результат. Не добавляй функций за пределами этих сценариев.',
    'Если в выбранной теме есть запрос: loading, success, empty, error. Не придумывай endpoint, поля ответа или авторизацию.',
    'Дизайн: desktop 1440px и mobile 390px, единые отступы, читаемый код, кнопка Назад, доступные контрасты, библиотечные иконки. Без лишнего маркетингового текста.',
    'Код будет написан самостоятельно по этому дизайну. Дай чёткие названия экранов, компонентов и состояний. Более ранние темы допускаются только как необходимая основа.',
  ].join('\n\n');
}
