import { COURSE_CATALOG } from '@/content/courses/catalog';
import type { CourseId } from '@/lib/courses/ids';
import type { InterfaceLocale } from '@/lib/locale';
import { courseDayCount } from './course-copy';
import { DESCRIPTIONS } from './course-descriptions';
import { text, type LocalizedText } from './localized-text';

// Technology/product names remain the proper names from the catalog. Subject
// names are translated explicitly; they never silently fall back to English.
const DISPLAY_NAMES: Partial<Record<CourseId, LocalizedText>> = {
  'javascript-pro': text(
    'JavaScript · Продвинутый',
    'Advanced JavaScript',
    'JavaScript · Пешрафта',
    'JavaScript avanzado',
  ),
  'backend-pro': text(
    'Бэкенд · Продвинутый',
    'Advanced Backend',
    'Барномасозии серверӣ · Пешрафта',
    'Backend avanzado',
  ),
  'architecture-expert': text(
    'Архитектура ПО · Продвинутый',
    'Advanced Software Architecture',
    'Меъмории нармафзор · Пешрафта',
    'Arquitectura de software avanzada',
  ),
  'ux-pro': text(
    'UX-дизайн · Продвинутый',
    'Advanced UX Design',
    'Тарроҳии UX · Пешрафта',
    'Diseño UX avanzado',
  ),
  'business-pro': text(
    'Бизнес · Продвинутый',
    'Advanced Business',
    'Соҳибкорӣ · Пешрафта',
    'Negocios avanzados',
  ),
  'react-advanced': text(
    'React · Продвинутый',
    'Advanced React',
    'React · Пешрафта',
    'React avanzado',
  ),
  'nextjs-advanced': text(
    'Next.js · Продвинутый',
    'Advanced Next.js',
    'Next.js · Пешрафта',
    'Next.js avanzado',
  ),
  'python-advanced': text(
    'Python · Продвинутый',
    'Advanced Python',
    'Python · Пешрафта',
    'Python avanzado',
  ),
  'nodejs-advanced': text(
    'Node.js · Продвинутый',
    'Advanced Node.js',
    'Node.js · Пешрафта',
    'Node.js avanzado',
  ),
  'sql-advanced': text(
    'SQL · Продвинутый',
    'Advanced SQL',
    'SQL · Пешрафта',
    'SQL avanzado',
  ),
  'typescript-advanced': text(
    'TypeScript · Продвинутый',
    'Advanced TypeScript',
    'TypeScript · Пешрафта',
    'TypeScript avanzado',
  ),
  'css-advanced': text(
    'CSS · Продвинутый',
    'Advanced CSS',
    'CSS · Пешрафта',
    'CSS avanzado',
  ),
  'html-advanced': text(
    'HTML · Продвинутый',
    'Advanced HTML',
    'HTML · Пешрафта',
    'HTML avanzado',
  ),
  'git-advanced': text(
    'Git · Продвинутый',
    'Advanced Git',
    'Git · Пешрафта',
    'Git avanzado',
  ),
  'algorithms-advanced': text(
    'Алгоритмы · Продвинутый',
    'Advanced Algorithms',
    'Алгоритмҳо · Пешрафта',
    'Algoritmos avanzados',
  ),
  'cpp-advanced': text(
    'C++ · Продвинутый',
    'Advanced C++',
    'C++ · Пешрафта',
    'C++ avanzado',
  ),
  'java-advanced': text(
    'Java · Продвинутый',
    'Advanced Java',
    'Java · Пешрафта',
    'Java avanzado',
  ),
  'csharp-advanced': text(
    'C# · Продвинутый',
    'Advanced C#',
    'C# · Пешрафта',
    'C# avanzado',
  ),
  'go-advanced': text(
    'Go · Продвинутый',
    'Advanced Go',
    'Go · Пешрафта',
    'Go avanzado',
  ),
  'rust-advanced': text(
    'Rust · Продвинутый',
    'Advanced Rust',
    'Rust · Пешрафта',
    'Rust avanzado',
  ),
  'php-advanced': text(
    'PHP · Продвинутый',
    'Advanced PHP',
    'PHP · Пешрафта',
    'PHP avanzado',
  ),
  'ruby-advanced': text(
    'Ruby · Продвинутый',
    'Advanced Ruby',
    'Ruby · Пешрафта',
    'Ruby avanzado',
  ),
  'bash-advanced': text(
    'Bash · Продвинутый',
    'Advanced Bash',
    'Bash · Пешрафта',
    'Bash avanzado',
  ),
  'swift-advanced': text(
    'Swift · Продвинутый',
    'Advanced Swift',
    'Swift · Пешрафта',
    'Swift avanzado',
  ),
  backend: text(
    'Серверная разработка',
    'Backend development',
    'Барномасозии серверӣ',
    'Desarrollo backend',
  ),
  mobile: text(
    'Мобильная разработка',
    'Mobile development',
    'Барномасозии мобилӣ',
    'Desarrollo móvil',
  ),
  'ux-design': text('UX/UI-дизайн', 'UX/UI Design', 'Тарҳрезии UX/UI', 'Diseño UX/UI'),
  'digital-marketing': text(
    'Цифровой маркетинг',
    'Digital Marketing',
    'Маркетинги рақамӣ',
    'Marketing digital',
  ),
  'data-analytics': text(
    'Аналитика данных',
    'Data Analytics',
    'Таҳлили додаҳо',
    'Análisis de datos',
  ),
  'business-foundations': text(
    'Основы бизнеса',
    'Business Foundations',
    'Асосҳои соҳибкорӣ',
    'Fundamentos de negocios',
  ),
  communication: text('Коммуникация', 'Communication', 'Муошират', 'Comunicación'),
  'content-creation': text(
    'Создание контента',
    'Content Creation',
    'Таҳияи муҳтаво',
    'Creación de contenido',
  ),
  'english-foundations': text(
    'Английский с нуля',
    'English Foundations',
    'Англисӣ аз сифр',
    'Inglés desde cero',
  ),
  'digital-literacy': text(
    'Цифровая грамотность',
    'Digital Literacy',
    'Саводи рақамӣ',
    'Alfabetización digital',
  ),
  'personal-productivity': text(
    'Личная продуктивность',
    'Personal Productivity',
    'Самаранокии шахсӣ',
    'Productividad personal',
  ),
  'management-foundations': text(
    'Основы управления',
    'Management Foundations',
    'Асосҳои идоракунӣ',
    'Fundamentos de gestión',
  ),
  'ai-fundamentals': text('Основы ИИ', 'AI Fundamentals', 'Асосҳои AI', 'Fundamentos de IA'),
  'ai-coding-tools': text(
    'ИИ-инструменты для кода',
    'AI Coding Tools',
    'Абзорҳои AI барои барномасозӣ',
    'Herramientas de IA para programar',
  ),
  'ai-cartoon-shorts': text(
    'Короткие ИИ-мультфильмы',
    'AI Cartoon Shorts',
    'Мултфилмҳои кӯтоҳ бо AI',
    'Cortos animados con IA',
  ),
  'context-engineering': text(
    'Инженерия контекста',
    'Context Engineering',
    'Муҳандисии контекст',
    'Ingeniería de contexto',
  ),
  'agent-harness': text('Каркас агентов', 'Agent Harness', 'Каркаси агентҳо', 'Arnés de agentes'),
  'ai-business-automation': text(
    'Автоматизация бизнеса с ИИ',
    'AI Business Automation',
    'Автоматикунонии тиҷорат бо AI',
    'Automatización empresarial con IA',
  ),
  'python-data-science': text(
    'Data Science и ML на Python',
    'Python Data Science',
    'Data Science ва ML бо Python',
    'Ciencia de datos con Python',
  ),
  'figma-ui-design': text(
    'Figma и UI-дизайн',
    'Figma & UI Design',
    'Figma ва тарҳрезии UI',
    'Diseño UI en Figma',
  ),
  'smm-targeting': text(
    'SMM, Reels и таргет',
    'SMM & Targeting',
    'SMM, Reels ва таргетинг',
    'SMM y publicidad segmentada',
  ),
  'video-editing': text(
    'Видеомонтаж с нуля',
    'Video Editing',
    'Монтажи видео аз сифр',
    'Edición de video desde cero',
  ),
  'excel-sheets-ai': text(
    'Excel, Google Таблицы и ИИ',
    'Excel & Google Sheets + AI',
    'Excel, Google Sheets ва AI',
    'Excel, Hojas de cálculo e IA',
  ),
  'freelance-career': text(
    'Фриланс и IT-карьера',
    'Freelance & Tech Career',
    'Фриланс ва касби IT',
    'Freelance y carrera tecnológica',
  ),
  'ecommerce-marketplaces': text(
    'E-Commerce и маркетплейсы',
    'E-Commerce & Marketplaces',
    'Тиҷорати онлайн ва маркетплейсҳо',
    'Comercio electrónico y marketplaces',
  ),
  'personal-finance': text(
    'Личные финансы и учёт',
    'Personal Finance',
    'Молияи шахсӣ ва ҳисобдорӣ',
    'Finanzas personales y contabilidad',
  ),
  'office-productivity': text(
    'ПК с нуля, Word и Google Workspace',
    'PC & Office Skills',
    'Компютер аз сифр ва барномаҳои офисӣ',
    'Ofimática y PC desde cero',
  ),
  'english-for-it': text(
    'Английский для IT и собеседований',
    'English for IT',
    'Англисӣ барои IT ва мусоҳиба',
    'Inglés para tecnología y entrevistas',
  ),
  'ielts-prep': text(
    'Подготовка к IELTS',
    'IELTS Preparation',
    'Омодагӣ ба IELTS',
    'Preparación para IELTS',
  ),
  'russian-business': text(
    'Деловой русский для работы',
    'Business Russian',
    'Забони русии корӣ',
    'Ruso profesional para negocios',
  ),
  'kids-game-dev': text(
    'Создание игр для детей',
    'Kids Game Development',
    'Сохтани бозиҳо барои кӯдакон',
    'Creación de videojuegos para niños',
  ),
};

const INTRODUCTION = text(
  'Вводный модуль',
  'Introductory module',
  'Модули муқаддимавӣ',
  'Módulo introductorio',
);

export function courseDisplayName(id: CourseId, locale: InterfaceLocale): string {
  const localized = DISPLAY_NAMES[id];
  if (localized) return localized[locale];
  // All remaining courses are named after their technology, not English UI text.
  return COURSE_CATALOG.find((course) => course.id === id)?.name ?? id;
}

export function courseDescription(id: CourseId, locale: InterfaceLocale): string {
  const description = DESCRIPTIONS[id][locale];
  const introductoryDays = COURSE_CATALOG.find((course) => course.id === id)?.introductoryDays;
  return introductoryDays
    ? `${INTRODUCTION[locale]} · ${courseDayCount(introductoryDays, locale)}. ${description}`
    : description;
}
