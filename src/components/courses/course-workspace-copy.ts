import type { InterfaceLocale } from '@/lib/locale';

/** Text for one phrase in every interface language. */
type Localized = Record<InterfaceLocale, string>;

export const TRACK_LABEL: Localized = {
  ru: 'Направление',
  tg: 'Самти омӯзиш',
  en: 'Learning track',
};

export const MASTERY_LABELS: Record<'done' | 'quiz' | 'retry', Localized> = {
  done: {
    ru: 'Результат теста: все вопросы дня пройдены',
    tg: 'Натиҷаи тест: ҳамаи саволҳои рӯз гузаштанд',
    en: 'Quiz result: all day questions passed',
  },
  quiz: {
    ru: 'Результат теста:',
    tg: 'Натиҷаи тест:',
    en: 'Quiz result:',
  },
  retry: {
    ru: 'пройти тест дня',
    tg: 'гузарондани тест',
    en: 'take the day quiz',
  },
};

export const MATERIALS_TITLE: Localized = {
  ru: 'Материалы курса',
  tg: 'Маводи курс',
  en: 'Course materials',
};

export const WRONG_ANSWER: Localized = {
  ru: 'Неверно — попробуйте ещё раз',
  tg: 'Нодуруст — бори дигар кӯшиш кунед',
  en: 'Incorrect — try again',
};
