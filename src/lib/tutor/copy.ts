import type { InterfaceLocale } from '@/lib/locale';

/** Text of the AI Tutor chat that is not in the shared learning copy. */
export const TUTOR_COPY: Record<
  InterfaceLocale,
  {
    welcome: string;
    online: string;
    local: string;
    resize: string;
    sendHint: string;
    openLesson: string;
    openAnswers: string;
    warningBadge: string;
    blockedBanner: string;
    webSources: string;
  }
> = {
  ru: {
    online: 'Ответ AI',
    local: 'Материалы DevAtlas',
    welcome: 'Какой вопрос разберём? Пришлите тему урока или фрагмент кода.',
    resize: 'Изменить ширину чата',
    sendHint: 'Enter — отправить · Shift+Enter — новая строка',
    openLesson: 'Открыть урок',
    openAnswers: 'Ответы и разбор',
    warningBadge: 'Предупреждение',
    blockedBanner: 'AI Tutor временно заблокирован на 3 дня.',
    webSources: 'Источники из сети:',
  },
  tg: {
    online: 'Ҷавоби зеҳни сунъӣ',
    local: 'Маводи DevAtlas',
    welcome: 'Кадом саволро дида мебароем? Мавзӯи дарс ё порчаи кодро фиристед.',
    resize: 'Тағйир додани паҳнои чат',
    sendHint: 'Enter — фиристодан · Shift+Enter — сатри нав',
    openLesson: 'Кушодани дарс',
    openAnswers: 'Ҷавобҳо ва таҳлил',
    warningBadge: 'Огоҳӣ',
    blockedBanner: 'AI Tutor барои 3 рӯз баста шудааст.',
    webSources: 'Манбаъҳои интернет:',
  },
  en: {
    online: 'AI answer',
    local: 'DevAtlas material',
    welcome: 'Hello! I am AI Tutor. What would you like to understand? Send a lesson topic or a piece of code.',
    resize: 'Resize chat panel',
    sendHint: 'Enter to send · Shift+Enter for a new line',
    openLesson: 'Open lesson',
    openAnswers: 'Q&A & breakdown',
    warningBadge: 'Warning',
    blockedBanner: 'AI Tutor is blocked for 3 days.',
    webSources: 'Web references:',
  },
};
