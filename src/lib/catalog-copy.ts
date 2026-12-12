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
  ),
  'backend-pro': text(
    'Бэкенд · Продвинутый',
    'Advanced Backend',
    'Барномасозии серверӣ · Пешрафта',
  ),
  'architecture-expert': text(
    'Архитектура ПО · Продвинутый',
    'Advanced Software Architecture',
    'Меъмории нармафзор · Пешрафта',
  ),
  'ux-pro': text(
    'UX-дизайн · Продвинутый',
    'Advanced UX Design',
    'Тарроҳии UX · Пешрафта',
  ),
  'business-pro': text(
    'Бизнес · Продвинутый',
    'Advanced Business',
    'Соҳибкорӣ · Пешрафта',
  ),
  'react-advanced': text(
    'React · Продвинутый',
    'Advanced React',
    'React · Пешрафта',
  ),
  'nextjs-advanced': text(
    'Next.js · Продвинутый',
    'Advanced Next.js',
    'Next.js · Пешрафта',
  ),
  'python-advanced': text(
    'Python · Продвинутый',
    'Advanced Python',
    'Python · Пешрафта',
  ),
  'nodejs-advanced': text(
    'Node.js · Продвинутый',
    'Advanced Node.js',
    'Node.js · Пешрафта',
  ),
  'sql-advanced': text(
    'SQL · Продвинутый',
    'Advanced SQL',
    'SQL · Пешрафта',
  ),
  'typescript-advanced': text(
    'TypeScript · Продвинутый',
    'Advanced TypeScript',
    'TypeScript · Пешрафта',
  ),
  'css-advanced': text(
    'CSS · Продвинутый',
    'Advanced CSS',
    'CSS · Пешрафта',
  ),
  'html-advanced': text(
    'HTML · Продвинутый',
    'Advanced HTML',
    'HTML · Пешрафта',
  ),
  'git-advanced': text(
    'Git · Продвинутый',
    'Advanced Git',
    'Git · Пешрафта',
  ),
  'algorithms-advanced': text(
    'Алгоритмы · Продвинутый',
    'Advanced Algorithms',
    'Алгоритмҳо · Пешрафта',
  ),
  'cpp-advanced': text(
    'C++ · Продвинутый',
    'Advanced C++',
    'C++ · Пешрафта',
  ),
  'java-advanced': text(
    'Java · Продвинутый',
    'Advanced Java',
    'Java · Пешрафта',
  ),
  'csharp-advanced': text(
    'C# · Продвинутый',
    'Advanced C#',
    'C# · Пешрафта',
  ),
  'go-advanced': text(
    'Go · Продвинутый',
    'Advanced Go',
    'Go · Пешрафта',
  ),
  'rust-advanced': text(
    'Rust · Продвинутый',
    'Advanced Rust',
    'Rust · Пешрафта',
  ),
  'php-advanced': text(
    'PHP · Продвинутый',
    'Advanced PHP',
    'PHP · Пешрафта',
  ),
  'ruby-advanced': text(
    'Ruby · Продвинутый',
    'Advanced Ruby',
    'Ruby · Пешрафта',
  ),
  'bash-advanced': text(
    'Bash · Продвинутый',
    'Advanced Bash',
    'Bash · Пешрафта',
  ),
  'swift-advanced': text(
    'Swift · Продвинутый',
    'Advanced Swift',
    'Swift · Пешрафта',
  ),
  backend: text(
    'Серверная разработка',
    'Backend development',
    'Барномасозии серверӣ',
  ),
  mobile: text(
    'Мобильная разработка',
    'Mobile development',
    'Барномасозии мобилӣ',
  ),
  'ux-design': text('UX/UI-дизайн', 'UX/UI Design', 'Тарҳрезии UX/UI'),
  'digital-marketing': text(
    'Цифровой маркетинг',
    'Digital Marketing',
    'Маркетинги рақамӣ',
  ),
  'data-analytics': text(
    'Аналитика данных',
    'Data Analytics',
    'Таҳлили додаҳо',
  ),
  'business-foundations': text(
    'Основы бизнеса',
    'Business Foundations',
    'Асосҳои соҳибкорӣ',
  ),
  communication: text('Коммуникация', 'Communication', 'Муошират'),
  'content-creation': text(
    'Создание контента',
    'Content Creation',
    'Таҳияи муҳтаво',
  ),
  'english-foundations': text(
    'Английский с нуля',
    'English Foundations',
    'Англисӣ аз сифр',
  ),
  'digital-literacy': text(
    'Цифровая грамотность',
    'Digital Literacy',
    'Саводи рақамӣ',
  ),
  'personal-productivity': text(
    'Личная продуктивность',
    'Personal Productivity',
    'Самаранокии шахсӣ',
  ),
  'management-foundations': text(
    'Основы управления',
    'Management Foundations',
    'Асосҳои идоракунӣ',
  ),
  'ai-fundamentals': text('Основы ИИ', 'AI Fundamentals', 'Асосҳои AI'),
  'ai-coding-tools': text(
    'ИИ-инструменты для кода',
    'AI Coding Tools',
    'Абзорҳои AI барои барномасозӣ',
  ),
  'ai-cartoon-shorts': text(
    'Короткие ИИ-мультфильмы',
    'AI Cartoon Shorts',
    'Мултфилмҳои кӯтоҳ бо AI',
  ),
  'context-engineering': text(
    'Инженерия контекста',
    'Context Engineering',
    'Муҳандисии контекст',
  ),
  'agent-harness': text('Каркас агентов', 'Agent Harness', 'Каркаси агентҳо'),
  'ai-business-automation': text(
    'Автоматизация бизнеса с ИИ',
    'AI Business Automation',
    'Автоматикунонии тиҷорат бо AI',
  ),
  'python-data-science': text(
    'Data Science и ML на Python',
    'Python Data Science',
    'Data Science ва ML бо Python',
  ),
  'figma-ui-design': text(
    'Figma и UI-дизайн',
    'Figma & UI Design',
    'Figma ва тарҳрезии UI',
  ),
  'smm-targeting': text(
    'SMM, Reels и таргет',
    'SMM & Targeting',
    'SMM, Reels ва таргетинг',
  ),
  'video-editing': text(
    'Видеомонтаж с нуля',
    'Video Editing',
    'Монтажи видео аз сифр',
  ),
  'excel-sheets-ai': text(
    'Excel, Google Таблицы и ИИ',
    'Excel & Google Sheets + AI',
    'Excel, Google Sheets ва AI',
  ),
  'freelance-career': text(
    'Фриланс и IT-карьера',
    'Freelance & Tech Career',
    'Фриланс ва касби IT',
  ),
  'ecommerce-marketplaces': text(
    'E-Commerce и маркетплейсы',
    'E-Commerce & Marketplaces',
    'Тиҷорати онлайн ва маркетплейсҳо',
  ),
  'personal-finance': text(
    'Личные финансы и учёт',
    'Personal Finance',
    'Молияи шахсӣ ва ҳисобдорӣ',
  ),
  'office-productivity': text(
    'ПК с нуля, Word и Google Workspace',
    'PC & Office Skills',
    'Компютер аз сифр ва барномаҳои офисӣ',
  ),
  'english-for-it': text(
    'Английский для IT и собеседований',
    'English for IT',
    'Англисӣ барои IT ва мусоҳиба',
  ),
  'ielts-prep': text(
    'Подготовка к IELTS',
    'IELTS Preparation',
    'Омодагӣ ба IELTS',
  ),
  'russian-business': text(
    'Деловой русский для работы',
    'Business Russian',
    'Забони русии корӣ',
  ),
  'kids-game-dev': text(
    'Создание игр для детей',
    'Kids Game Development',
    'Сохтани бозиҳо барои кӯдакон',
  ),
};

const INTRODUCTION = text(
  'Вводный модуль',
  'Introductory module',
  'Модули муқаддимавӣ',
);

export function courseDisplayName(id: CourseId, locale: InterfaceLocale): string {
  const localized = DISPLAY_NAMES[id];
  if (localized) return localized[locale];
  // All remaining courses are named after their technology, not English UI text.
  return COURSE_CATALOG.find((course) => course.id === id)?.name ?? id;
}

export function courseDescription(id: CourseId, locale: InterfaceLocale): string {
  const description = DESCRIPTIONS[id][locale];
  const course = COURSE_CATALOG.find((entry) => entry.id === id);
  if (!course?.publishedDays || (course.publishedDays === 30 && !course.introductoryDays)) {
    return description;
  }
  const intro = course.introductoryDays ? `${INTRODUCTION[locale]} · ` : '';
  return `${intro}${courseDayCount(course.publishedDays, locale)}. ${description}`;
}
