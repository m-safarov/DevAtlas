import type { InterfaceLocale } from '@/lib/locale';

export type WeeklyChallenge = {
  id: string;
  weekBadge: string;
  xpReward: number;
  difficulty: 'Start' | 'Middle' | 'Pro';
  title: Record<InterfaceLocale, string>;
  brief: Record<InterfaceLocale, string>;
  steps: Record<InterfaceLocale, string[]>;
  practiceHref: string;
};

const T = (tg: string, ru: string, en: string, es: string): Record<InterfaceLocale, string> => ({
  tg,
  ru,
  en,
  es,
});

export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    id: 'week-landing-7d',
    weekBadge: '7-DAY CHALLENGE',
    xpReward: 250,
    difficulty: 'Start',
    title: T(
      'Аввалин сайти визитӣ дар 7 рӯз',
      'Первый сайт-визитка за 7 дней',
      'Ship Your First Landing Page in 7 Days',
      'Publica tu primera landing en 7 días',
    ),
    brief: T(
      'Дар HTML ва CSS саҳифаи шахсӣ бо бахшҳои «Дар бораи ман», «Малакаҳо» ва «Тамос» созед ва дар мобилӣ санҷед.',
      'Сверстайте адаптивную личную страницу на HTML и CSS с блоками «Обо мне», «Навыки» и «Контакты».',
      'Build a responsive personal page in HTML & CSS with Hero, Skills, Projects, and Contact sections.',
      'Crea una página personal responsiva con HTML y CSS con secciones de perfil, habilidades y contacto.',
    ),
    steps: {
      tg: [
        'Сохтори семантикии header, main, footer дар Sandbox',
        'Танзими Grid/Flexbox барои экранҳои 390px ва 1280px',
        'Илова кардан ба Портфолио ва фиристодан ба Showcase',
      ],
      ru: [
        'Соберите семантический каркас header/main/footer в Sandbox',
        'Проверьте адаптивность Grid/Flexbox на 390px и 1280px',
        'Добавьте ссылку в Портфолио и опубликуйте в Showcase',
      ],
      en: [
        'Build semantic header/main/footer structure in Sandbox',
        'Verify Flexbox/Grid responsiveness on 390px and 1280px',
        'Add project to Portfolio and publish in Community Showcase',
      ],
      es: [
        'Crea estructura semántica header/main/footer en Sandbox',
        'Comprueba el diseño responsivo en 390px y 1280px',
        'Publica tu resultado en el Showcase',
      ],
    },
    practiceHref: '/sandbox',
  },
  {
    id: 'week-sql-analytics',
    weekBadge: 'DATA SPRINT',
    xpReward: 300,
    difficulty: 'Middle',
    title: T(
      'Таҳлили фурӯш бо SQL JOIN (WASM)',
      'Аналитика продаж на SQL JOIN (WASM)',
      'Sales Analytics with SQL JOINs in Browser',
      'Analítica de ventas con SQL JOIN',
    ),
    brief: T(
      'Бо истифода аз SQLite WASM дар Sandbox ҷадвалҳои users ва orders-ро пайваст кунед ва муштариёни бе заказро ёбед.',
      'В SQLite WASM песочнице соедините таблицы users и orders, посчитайте заказы и найдите клиентов без покупок.',
      'Use browser SQLite WASM in Sandbox to join users and orders and spot customers with zero orders.',
      'Usa SQLite WASM en Sandbox para unir users y orders y detectar clientes sin compras.',
    ),
    steps: {
      tg: [
        'Дар /visualizers фарқи INNER ва LEFT JOIN-ро бинед',
        'Дар /sandbox режими SQLite WASM-ро кушода дархост нависед',
        'Натиҷаро бо GROUP BY ва ORDER BY гурӯҳбандӣ кунед',
      ],
      ru: [
        'Разберите разницу INNER и LEFT JOIN в /visualizers',
        'Запустите запрос в режиме SQLite WASM в /sandbox',
        'Добавьте агрегацию GROUP BY и сортировку ORDER BY',
      ],
      en: [
        'Inspect INNER vs LEFT JOIN in /visualizers',
        'Run your query in SQLite WASM mode inside /sandbox',
        'Add GROUP BY totals and ORDER BY ranking',
      ],
      es: [
        'Compara INNER y LEFT JOIN en /visualizers',
        'Ejecuta la consulta en modo SQLite WASM en /sandbox',
        'Agrega GROUP BY y ORDER BY',
      ],
    },
    practiceHref: '/visualizers',
  },
  {
    id: 'week-telegram-shop',
    weekBadge: 'FREELANCE SPRINT',
    xpReward: 400,
    difficulty: 'Pro',
    title: T(
      'Прототипи Telegram-боти мағоза',
      'Прототип Telegram-бота для магазина',
      'Build a Commercial Telegram Shop Bot Prototype',
      'Prototipo de Bot Tienda en Telegram',
    ),
    brief: T(
      'Менюи маҳсулот бо тугмаҳои inline, қабули рақами телефон ва фиристодани заказ ба гурӯҳи админ созед.',
      'Спроектируйте каталог с inline-кнопками, сбор контакта и мгновенное уведомление о заказе админу.',
      'Design a product menu with inline keyboards, order capture, and instant admin notifications.',
      'Diseña un catálogo con botones inline, captura de pedidos y aviso al administrador.',
    ),
    steps: {
      tg: [
        'Аз воркшопи Telegram Bots модулҳои 1–4-ро гузаред',
        'Сохтори тугмаҳо ва callback_data-ро дар JS/Python нависед',
        'Натиҷаро дар Портфолио ҳамчун кейси фриланс сабт кунед',
      ],
      ru: [
        'Пройдите 4 модуля воркшопа Telegram Bots',
        'Опишите меню inline-кнопок и обработку callback_data',
        'Оформите проект в /portfolio как фриланс-кейс',
      ],
      en: [
        'Complete the Telegram Bots modules',
        'Implement inline keyboard menu and callback_data routing',
        'Document the case study inside /portfolio',
      ],
      es: [
        'Completa los módulos de Bots de Telegram',
        'Implementa menús inline y callback_data',
        'Añade el caso práctico a tu /portfolio',
      ],
    },
    practiceHref: '/workshops/telegram-bots',
  },
];

const CHALLENGE_STORAGE_KEY = 'devatlas-weekly-challenges-v1';

export function loadCompletedChallengeSteps(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHALLENGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function saveCompletedChallengeSteps(map: Record<string, boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota errors */
  }
}
