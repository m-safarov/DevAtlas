import { coursePublishedDays } from '@/content/courses/catalog';
import type { CourseId } from '@/lib/courses/ids';
import type { InterfaceLocale } from '@/lib/locale';

export type CareerBundle = {
  id: string;
  durationDays: number;
  dailyMinutes: number;
  title: Record<InterfaceLocale, string>;
  subtitle: Record<InterfaceLocale, string>;
  outcome: Record<InterfaceLocale, string>;
  courses: CourseId[];
};

const T = (tg: string, ru: string, en: string, es: string): Record<InterfaceLocale, string> => ({
  tg,
  ru,
  en,
  es,
});

const BUNDLES: Omit<CareerBundle, 'durationDays'>[] = [
  {
    id: 'bundle-frontend-90',
    dailyMinutes: 25,
    title: T(
      'Frontend Developer (аз 0 то Junior)',
      'Frontend-разработчик (с нуля до Junior)',
      'Frontend Developer (Zero to Junior)',
      'Desarrollador Frontend (De cero a Junior)',
    ),
    subtitle: T(
      'Ҳама чиз барои сохтани сайтҳои замонавӣ ва гирифтани аввалин кор ё закази фриланс.',
      'Полный маршрут для создания современных веб-приложений и выхода на первую работу.',
      'Complete route to build modern web apps and land your first frontend job or client.',
      'Ruta completa para crear apps web modernas y conseguir tu primer trabajo.',
    ),
    outcome: T(
      '3 сайти зинда дар портфолио + React/Next.js + Git',
      '3 боевых проекта в портфолио + React/Next.js + Git',
      '3 deployed portfolio apps + React/Next.js + Git',
      '3 apps publicadas + React/Next.js + Git',
    ),
    courses: ['html', 'css', 'javascript-1', 'javascript-2', 'typescript', 'react', 'nextjs', 'git'],
  },
  {
    id: 'bundle-backend-90',
    dailyMinutes: 30,
    title: T(
      'Backend, DevOps & SQL Developer',
      'Backend, DevOps и SQL-разработчик',
      'Backend, DevOps & SQL Engineer',
      'Ingeniero Backend, DevOps y SQL',
    ),
    subtitle: T(
      'API, сервер, базаи маълумот, Docker, амният ва деплойи лоиҳаҳои воқеӣ.',
      'API, серверная логика, базы данных, Docker, безопасность и надёжный деплой.',
      'REST APIs, databases, Docker, security hardening and production deployment.',
      'APIs, bases de datos, Docker, seguridad y despliegue en producción.',
    ),
    outcome: T(
      'REST API + Docker + Supabase/SQL + портфолиои серверӣ',
      'Production REST API + Docker + SQL-база + деплой',
      'Production REST API + Docker + SQL + CI/CD deploy',
      'REST API en producción + Docker + SQL + CI/CD',
    ),
    courses: ['nodejs', 'sql', 'backend', 'supabase-saas', 'devops-docker', 'cybersecurity', 'backend-pro'],
  },
  {
    id: 'bundle-ai-60',
    dailyMinutes: 20,
    title: T(
      'AI-мутахассис, Ботҳо ва Автоматизатсия',
      'AI-специалист, боты и автоматизация',
      'AI Specialist, Bots & Automation',
      'Especialista en IA, Bots y Automatización',
    ),
    subtitle: T(
      'Аз асосҳои LLM ва Telegram-ботҳо то агентҳо ва автоматизатсияи бизнеси воқеӣ.',
      'От основ LLM и Telegram-ботов до контекстных агентов и автоматизации бизнеса.',
      'From LLM fundamentals and Telegram bots to context engineering and business automation.',
      'Desde fundamentos LLM y bots de Telegram hasta agentes y automatización.',
    ),
    outcome: T(
      'AI-агентҳо + Telegram-бот + автоматизатсияи CRM/Sheets',
      'Собственные AI-агенты + Telegram-бот + автоворонки',
      'Custom AI agents + Telegram bot + business automations',
      'Agentes de IA + bot de Telegram + automatizaciones',
    ),
    courses: ['ai-fundamentals', 'ai-coding-tools', 'telegram-bots', 'ai-business-automation', 'context-engineering', 'agent-harness'],
  },
  {
    id: 'bundle-design-growth-60',
    dailyMinutes: 20,
    title: T(
      'Дизайн, SMM, Видео ва Бизнеси Онлайн',
      'Дизайн, SMM, видео и онлайн-бизнес',
      'Figma UI, SMM, Video & E-Commerce',
      'Diseño Figma, SMM, Video y E-Commerce',
    ),
    subtitle: T(
      'Барои онҳое, ки бе коди сахт мехоҳанд касби сердаромади рақамӣ ва фриланс гиранд.',
      'Для тех, кто хочет востребованную цифровую профессию и заказы без сложного кода.',
      'For learners who want high-demand creative, marketing and freelance skills without heavy coding.',
      'Para quienes buscan una profesión digital demandada sin programación pesada.',
    ),
    outcome: T(
      'Кейси Figma + портфолиои SMM/Reels + фриланс-профил',
      'UI-кейс в Figma + Reels/SMM-портфолио + стратегия заказов',
      'Figma UI case + SMM/video portfolio + freelance pipeline',
      'Caso Figma + portafolio SMM/video + estrategia freelance',
    ),
    courses: ['figma-ui-design', 'ux-design', 'smm-targeting', 'video-editing', 'ecommerce-marketplaces', 'freelance-career'],
  },
  {
    id: 'bundle-qa-python-60',
    dailyMinutes: 25,
    title: T(
      'QA Testing, Python & Data Science',
      'QA-тестирование, Python и Data Science',
      'QA Testing, Python & Data Science Track',
      'Ruta QA Testing, Python y Ciencia de Datos',
    ),
    subtitle: T(
      'Тестгузорӣ аз сифр то Junior QA, Python, аналитика ва English барои IT.',
      'Тестирование ПО с нуля до Junior QA, Python, аналитика данных и английский для IT.',
      'Software testing from zero to Junior QA, Python, data science and IT English.',
      'Pruebas de software de cero a Junior QA, Python, datos e inglés para TI.',
    ),
    outcome: T(
      'Playwright E2E + портфолиои QA/Data + резюмеи англисӣ',
      'Playwright E2E + кейсы QA/ML + резюме для IT-интервью',
      'Playwright E2E + QA/ML portfolio + interview-ready CV',
      'Playwright E2E + portafolio QA/ML + CV técnico',
    ),
    courses: ['qa-testing', 'python', 'python-data-science', 'excel-sheets-ai', 'english-for-it', 'git'],
  },
];

/** The length comes from the real course schedule, so a bundle never promises fewer days than its courses hold. */
export const CAREER_BUNDLES: CareerBundle[] = BUNDLES.map((bundle) => ({
  ...bundle,
  durationDays: bundle.courses.reduce((days, course) => days + coursePublishedDays(course), 0),
}));

export type PlacementLevel = 'zero' | 'basics' | 'projects';

export function pickStartingCourse(roadmap: readonly CourseId[], level: PlacementLevel): CourseId {
  if (roadmap.length === 0) return 'html';
  if (level === 'zero') return roadmap[0];
  if (level === 'basics') return roadmap[Math.min(1, roadmap.length - 1)];
  return roadmap[Math.min(2, roadmap.length - 1)];
}
