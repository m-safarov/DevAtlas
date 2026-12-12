import type { Locale } from '@/lib/locale';

export const TELEGRAM_CONTINUE_PATH = '/telegram/continue';

const TELEGRAM_SCREENS = new Set([
  '/arena', '/career-test', '/certificates', '/courses', '/plans', '/portfolio', '/programs',
  '/progress', '/revision', '/settings#telegram', '/sandbox', '/ultra-studio', '/visualizers', '/workshops',
]);

export function telegramScreen(screen: unknown) {
  if (screen === undefined) return null;
  return typeof screen === 'string' && TELEGRAM_SCREENS.has(screen) ? screen : '/courses';
}

export const TELEGRAM_CONTINUE_COPY = {
  ru: {
    label: 'Продолжить урок',
    opening: 'Открываем DevAtlas…',
    loading: 'Открываем ваш урок…',
    failed: 'Не удалось найти ваш урок. Попробуйте ещё раз или откройте каталог.',
    retry: 'Повторить',
    catalog: 'Каталог курсов',
  },
  tg: {
    label: 'Идомаи дарс',
    opening: 'DevAtlas-ро мекушоем…',
    loading: 'Дарси шуморо мекушоем…',
    failed: 'Дарси шуморо пайдо карда натавонистем. Дубора кӯшиш кунед ё феҳристро кушоед.',
    retry: 'Дубора кӯшиш кардан',
    catalog: 'Феҳристи курсҳо',
  },
  en: {
    label: 'Continue lesson',
    opening: 'Opening DevAtlas…',
    loading: 'Opening your lesson…',
    failed: 'We could not find your lesson. Try again or open the course catalog.',
    retry: 'Try again',
    catalog: 'Course catalog',
  },
} satisfies Record<Locale, Record<string, string>>;

export type TelegramLanguage = Locale;
