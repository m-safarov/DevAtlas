import type { ActiveInterfaceLocale } from '@/lib/locale';
import type { PlanId } from '@/lib/billing/plans';

export type LabListing = {
  slug: string;
  plan: PlanId;
  kind: 'js' | 'sql';
  title: Record<ActiveInterfaceLocale, string>;
  summary: Record<ActiveInterfaceLocale, string>;
  relatedCourses: readonly string[];
  lessonCount: number;
};
const en = {
  labs: 'Courses with an interactive lab',
  all: 'All courses',
  free: 'Free',
  filter: 'Course access',
  exercises: 'Exercises',
  catalog: 'Course catalog',
  start: 'Open lab',
  run: 'Run checks',
  running: 'Checking…',
  task: 'Your assignment',
  hint: 'Show hint',
  example: 'Sample data',
  editor: 'Your code',
  passed: 'Passed',
  failed: 'Try again',
  actual: 'Your result',
  expected: 'Expected',
  case: 'Test',
  retry: 'Retry',
  loading: 'Opening the lab…',
  error: 'The lab could not load.',
  unavailable: 'The checker could not run. Try again.',
  login: 'Sign in',
  plans: 'See plans',
  access: 'This lab is included in',
  success: 'All checks passed.',
  next: 'Next exercise',
  back: 'Back to catalog',
  related: 'Practice with real data',
  progress: 'Exercises passed',
};
export const LAB_COPY: Record<ActiveInterfaceLocale, typeof en> = {
  en,
  ru: {
    labs: 'Курсы с интерактивной практикой',
    all: 'Все курсы',
    free: 'Бесплатно',
    filter: 'Доступ к курсам',
    exercises: 'Задания',
    catalog: 'Каталог курсов',
    start: 'Открыть практику',
    run: 'Запустить проверку',
    running: 'Проверяем…',
    task: 'Ваше задание',
    hint: 'Показать подсказку',
    example: 'Пример данных',
    editor: 'Ваш код',
    passed: 'Пройдено',
    failed: 'Попробуйте ещё раз',
    actual: 'Ваш результат',
    expected: 'Ожидается',
    case: 'Тест',
    retry: 'Повторить',
    loading: 'Открываем практику…',
    error: 'Не удалось загрузить практику.',
    unavailable: 'Проверка не запустилась. Попробуйте снова.',
    login: 'Войти',
    plans: 'Посмотреть тарифы',
    access: 'Эта практика входит в',
    success: 'Все проверки пройдены.',
    next: 'Следующее задание',
    back: 'К каталогу',
    related: 'Практика с данными',
    progress: 'Заданий пройдено',
  },
  tg: {
    labs: 'Курсҳо бо машқҳои интерактивӣ',
    all: 'Ҳамаи курсҳо',
    free: 'Ройгон',
    filter: 'Дастрасӣ ба курсҳо',
    exercises: 'Машқҳо',
    catalog: 'Каталоги курсҳо',
    start: 'Кушодани машқ',
    run: 'Санҷидани код',
    running: 'Санҷида мешавад…',
    task: 'Супориши шумо',
    hint: 'Дидани роҳнамо',
    example: 'Намунаи додаҳо',
    editor: 'Коди шумо',
    passed: 'Гузашт',
    failed: 'Бори дигар кӯшиш кунед',
    actual: 'Натиҷаи шумо',
    expected: 'Натиҷаи интизорӣ',
    case: 'Санҷиш',
    retry: 'Такрор',
    loading: 'Машқ бор мешавад…',
    error: 'Машқ бор нашуд.',
    unavailable: 'Санҷиш иҷро нашуд. Аз нав кӯшиш кунед.',
    login: 'Ворид шудан',
    plans: 'Дидани тарифҳо',
    access: 'Ин машқ дар тариф дастрас аст',
    success: 'Ҳамаи санҷишҳо гузаштанд.',
    next: 'Машқи навбатӣ',
    back: 'Ба каталог',
    related: 'Машқ бо додаҳо',
    progress: 'Машқҳои гузашта',
  },
};

export function labPath(slug: string) {
  return '/labs/' + slug;
}

export function labPlanName(plan: PlanId, locale: ActiveInterfaceLocale) {
  return plan === 'start' ? LAB_COPY[locale].free : plan === 'pro' ? 'Pro' : 'Ultra';
}
