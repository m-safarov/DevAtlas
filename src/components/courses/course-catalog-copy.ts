import { courseTopicCount } from '@/lib/course-copy';
import type { InterfaceLocale } from '@/lib/locale';

/** Text of the course cards and the catalog heading. */
type CatalogCopy = {
  title: string;
  intro: string;
  route: string;
  routeNote: string;
  selected: string;
  recommended: string;
  jsDescription: string;
  after: string;
  fromZero: string;
  ready: (count: number) => string;
  wait: string;
  unavailable: string;
  checking: string;
  choose: string;
  continue: string;
};

export const CATALOG_UI: Record<InterfaceLocale, CatalogCopy> = {
  ru: {
    title: 'Все курсы',
    intro:
      'Курсы для самостоятельного обучения доступны бесплатно. Pro добавляет презентации и чат с ИИ-наставником. Ultra включает голосового помощника.',
    route: 'Рекомендуемый путь для веб-разработки',
    routeNote: 'Начните с HTML. Каждый следующий день открывается после завершения предыдущего.',
    selected: 'Выбрано',
    recommended: 'Рекомендуем начать',
    jsDescription: 'Месяц 1 — JS1: основы языка с нуля, функции, массивы, объекты, DOM и формы. Месяц 2 — JS2: работа с сервером, async/await, API и Axios.',
    after: 'После ',
    fromZero: 'Можно начать с нуля',
    ready: (count) => `${courseTopicCount(count, 'ru')} · можно учиться`,
    wait: 'Материалы ожидаются',
    unavailable: 'Статус материалов недоступен',
    checking: 'Проверяем материалы…',
    choose: 'Выбрать',
    continue: 'Продолжить курс',
  },
  en: {
    title: 'All courses',
    intro:
      'Core self-study courses are free. Pro adds lesson presentations and AI Tutor chat. Ultra includes the voice assistant.',
    route: 'Recommended web development path',
    routeNote: 'Study Git alongside this path. C++ is a separate path.',
    selected: 'Selected',
    recommended: 'Recommended start',
    jsDescription:
      'Month 1 — JS1: language basics from zero, functions, arrays, objects, the DOM and forms. Month 2 — JS2: talking to a server, async/await, APIs and Axios.',
    after: 'After ',
    fromZero: 'Start from scratch',
    ready: (count) => `${count} topics · ready`,
    wait: 'Waiting for materials',
    unavailable: 'Material status unavailable',
    checking: 'Checking materials…',
    choose: 'Choose course',
    continue: 'Continue course',
  },
  tg: {
    title: 'Ҳамаи курсҳо',
    intro:
      'Курсҳо барои омӯзиши мустақилона ройгонанд. Pro муаррифии дарсҳо ва чат бо роҳнамои AI илова мекунад. Ultra ёвари овозӣ дорад.',
    route: 'Роҳи тавсияшавандаи веб-барномасозӣ',
    routeNote: 'Git-ро ҳамзамон омӯзед. C++ самти алоҳида аст.',
    selected: 'Интихоб шудааст',
    recommended: 'Аз ин ҷо оғоз кунед',
    jsDescription: 'Моҳи 1 — JS1: асосҳои забон аз сифр, функсияҳо, массивҳо, объектҳо, DOM ва формаҳо. Моҳи 2 — JS2: кор бо сервер, async/await, API ва Axios.',
    after: 'Баъд аз ',
    fromZero: 'Аз сифр оғоз кардан мумкин',
    ready: (count) => `${count} мавзӯъ · омода`,
    wait: 'Мавод ҳоло омода нест',
    unavailable: 'Ҳолати мавод дастрас нест',
    checking: 'Мавод санҷида мешавад…',
    choose: 'Интихоби курс',
    continue: 'Идома додани курс',
  },
};

/** Text of the category browser, search and empty state. */
export const BROWSE_COPY: Record<InterfaceLocale, Record<string, string>> = {
  ru: {
    back: 'Назад к направлениям',
    categories: 'Направления обучения',
    all: 'Все направления',
    allTracks: 'Все специализации',

    programming: 'Специализации в программировании',
    reset: 'Сбросить фильтры',
    empty: 'В этом направлении пока нет подходящих курсов. Выберите другое или измените поиск.',
    intro: 'Вводный модуль',
    search: 'Название курса или навык',
    searchLabel: 'Найти курс',
    noResults: 'Курс не найден. Попробуйте другое название.',
  },
  en: {
    back: 'Back to directions',
    categories: 'Explore learning paths',
    all: 'All categories',
    allTracks: 'All specializations',

    programming: 'Programming specializations',
    reset: 'Reset filters',
    empty:
      'No matching courses in this category yet. Choose another category or change your search.',
    intro: 'Introductory module',
    search: 'Course name or skill',
    searchLabel: 'Find a course',
    noResults: 'No courses found. Try another name.',
  },
  tg: {
    back: 'Бозгашт ба самтҳо',
    categories: 'Самтҳои омӯзиш',
    all: 'Ҳамаи самтҳо',
    allTracks: 'Ҳамаи ихтисосҳо',

    programming: 'Ихтисосҳои барномасозӣ',
    reset: 'Тоза кардани филтрҳо',
    empty: 'Дар ин самт курси мувофиқ ҳоло нест. Самти дигар ё ҷустуҷӯи дигарро интихоб кунед.',
    intro: 'Модули муқаддимавӣ',
    search: 'Номи курс ё малака',
    searchLabel: 'Ҷустуҷӯи курс',
    noResults: 'Курс ёфт нашуд. Номи дигарро санҷед.',
  },
};

/** "3 courses" with the correct plural form for each language. */
export function courseCountLabel(count: number, locale: InterfaceLocale) {
  const plural = new Intl.PluralRules(locale).select(count);
  if (locale === 'ru')
    return `${count} ${plural === 'one' ? 'курс' : plural === 'few' ? 'курса' : 'курсов'}`;
  if (locale === 'tg') return `${count} курс`;
  return `${count} ${count === 1 ? 'course' : 'courses'}`;
}

export const FILTER_COPY: Record<
  InterfaceLocale,
  { category: string; track: string; projects: string; compare: string }
> = {
  ru: {
    category: 'Направление',
    track: 'Специализация',
    projects: 'Проектные практикумы',
    compare: 'Сравнить тарифы',
  },
  tg: {
    category: 'Самт',
    track: 'Ихтисос',
    projects: 'Машқҳои лоиҳавӣ',
    compare: 'Муқоисаи тарофаҳо',
  },
  en: { category: 'Category', track: 'Track', projects: 'Project labs', compare: 'Compare plans' },
};
