// The 15 onboarding questions and their shared types.

/** Locales supported by onboarding copy. */
export type OnboardingLocale = 'tg' | 'ru' | 'en' | 'es';
export type Text = Record<'tg' | 'ru' | 'en', string> & { es?: string };
export function onboardingLocale(locale: string): OnboardingLocale {
  if (locale === 'tg' || locale === 'ru' || locale === 'en' || locale === 'es') return locale;
  return 'en';
}
/** The text in the given language, or English when that language has none. */
export function pickText(text: Text, locale: OnboardingLocale): string {
  return text[locale] ?? text.en;
}

export interface OnboardingQuestion {
  id: QuestionId;
  question: Text;
  options: { value: string; label: Text }[];
}
export type QuestionId =
  | 'goal'
  | 'direction'
  | 'computer'
  | 'coded'
  | 'html'
  | 'javascript'
  | 'react'
  | 'device'
  | 'minutes'
  | 'days'
  | 'style'
  | 'english'
  | 'claimedLevel'
  | 'deadline'
  | 'language'
  | 'interview';
export type OnboardingAnswers = Partial<Record<QuestionId, string>>;
type ActiveQuestionId = Exclude<QuestionId, 'english'>;
type ActiveQuestion = OnboardingQuestion & { id: ActiveQuestionId };

/** A question about how well the learner knows a technology. */
const level = (id: ActiveQuestionId, tg: string, ru: string, en: string): ActiveQuestion => ({
  id,
  question: { tg, ru, en },
  options: [
    { value: 'none', label: { tg: 'Тамоман намедонам', ru: 'Совсем не знаю', en: 'Not at all' } },
    { value: 'basic', label: { tg: 'Каме медонам', ru: 'Знаю основы', en: 'I know the basics' } },
    {
      value: 'good',
      label: {
        tg: 'Хуб медонам, проект сохтаам',
        ru: 'Знаю хорошо, делал проект',
        en: 'Well — I built a project',
      },
    },
  ],
});

const BASE_QUESTIONS: ActiveQuestion[] = [
  {
    id: 'language',
    question: {
      tg: 'Бо кадом забон идома медиҳед?',
      ru: 'На каком языке продолжить?',
      en: 'Which language would you like to continue in?',
    },
    options: [
      { value: 'tg', label: { tg: 'Тоҷикӣ', ru: 'Таджикский', en: 'Tajik' } },
      { value: 'ru', label: { tg: 'Русӣ', ru: 'Русский', en: 'Russian' } },
      { value: 'en', label: { tg: 'Англисӣ', ru: 'Английский', en: 'English' } },
    ],
  },
  {
    id: 'goal',
    question: {
      tg: 'Мақсади асосии шумо чист?',
      ru: 'Какая у вас главная цель?',
      en: 'What is your main goal?',
    },
    options: [
      {
        value: 'job',
        label: {
          tg: 'Кор ёфтан ҳамчун разработчик',
          ru: 'Найти работу разработчиком',
          en: 'Get a developer job',
        },
      },
      {
        value: 'freelance',
        label: { tg: 'Фриланс ва фармоишҳо', ru: 'Фриланс и заказы', en: 'Freelance and clients' },
      },
      {
        value: 'own',
        label: {
          tg: 'Лоиҳа ё бизнеси худам',
          ru: 'Свой проект или бизнес',
          en: 'My own project or business',
        },
      },
      {
        value: 'curious',
        label: { tg: 'Танҳо фаҳмидан мехоҳам', ru: 'Просто хочу разобраться', en: 'Just curious' },
      },
    ],
  },
  {
    id: 'direction',
    question: {
      tg: 'Кадом самт ба шумо бештар маъқул аст?',
      ru: 'Какое направление вам ближе?',
      en: 'Which direction interests you most?',
    },
    options: [
      {
        value: 'frontend',
        label: {
          tg: 'Сайтҳо ва интерфейс (Frontend)',
          ru: 'Сайты и интерфейсы (Frontend)',
          en: 'Websites and interfaces (Frontend)',
        },
      },
      {
        value: 'backend',
        label: {
          tg: 'Сервер ва база (Backend)',
          ru: 'Сервер и базы данных (Backend)',
          en: 'Servers and databases (Backend)',
        },
      },
      {
        value: 'mobile',
        label: { tg: 'Барномаҳои телефон', ru: 'Мобильные приложения', en: 'Mobile apps' },
      },
      { value: 'data', label: { tg: 'Маълумот ва AI', ru: 'Данные и AI', en: 'Data and AI' } },
      {
        value: 'design',
        label: { tg: 'Дизайн (UX/UI)', ru: 'Дизайн (UX/UI)', en: 'Design (UX/UI)' },
      },
      {
        value: 'business',
        label: {
          tg: 'Маркетинг ва бизнес',
          ru: 'Маркетинг и бизнес',
          en: 'Marketing and business',
        },
      },
      { value: 'unknown', label: { tg: 'Ҳоло намедонам', ru: 'Пока не знаю', en: 'Not sure yet' } },
    ],
  },
  {
    id: 'computer',
    question: {
      tg: 'Бо компютер чӣ қадар озод кор мекунед?',
      ru: 'Насколько уверенно вы пользуетесь компьютером?',
      en: 'How comfortable are you with a computer?',
    },
    options: [
      {
        value: 'new',
        label: {
          tg: 'Душвор: файл ва папка ҳам нав аст',
          ru: 'Сложно: файлы и папки — новое',
          en: 'Hard: files and folders are new',
        },
      },
      { value: 'ok', label: { tg: 'Муқаррарӣ', ru: 'Обычно', en: 'Normal' } },
      {
        value: 'good',
        label: {
          tg: 'Хуб, барномаҳо насб мекунам',
          ru: 'Уверенно, сам ставлю программы',
          en: 'Confident, I install software',
        },
      },
    ],
  },
  {
    id: 'coded',
    question: {
      tg: 'Ягон бор код навиштаед?',
      ru: 'Вы когда-нибудь писали код?',
      en: 'Have you ever written code?',
    },
    options: [
      { value: 'never', label: { tg: 'Ҳеҷ гоҳ', ru: 'Никогда', en: 'Never' } },
      {
        value: 'little',
        label: {
          tg: 'Каме, аз видео ё курс',
          ru: 'Немного, по видео или курсу',
          en: 'A little, from videos or a course',
        },
      },
      { value: 'yes', label: { tg: 'Бале, мунтазам', ru: 'Да, регулярно', en: 'Yes, regularly' } },
    ],
  },
  level(
    'html',
    'HTML ва CSS-ро чӣ қадар медонед?',
    'Насколько вы знаете HTML и CSS?',
    'How well do you know HTML and CSS?',
  ),
  level(
    'javascript',
    'JavaScript-ро чӣ қадар медонед?',
    'Насколько вы знаете JavaScript?',
    'How well do you know JavaScript?',
  ),
  level(
    'react',
    'React-ро чӣ қадар медонед?',
    'Насколько вы знаете React?',
    'How well do you know React?',
  ),
  {
    id: 'device',
    question: {
      tg: 'Дар чӣ мехонед?',
      ru: 'На чём вы будете учиться?',
      en: 'What will you study on?',
    },
    options: [
      {
        value: 'computer',
        label: { tg: 'Компютер ё ноутбук', ru: 'Компьютер или ноутбук', en: 'Computer or laptop' },
      },
      { value: 'phone', label: { tg: 'Фақат телефон', ru: 'Только телефон', en: 'Phone only' } },
    ],
  },
  {
    id: 'minutes',
    question: {
      tg: 'Дар як рӯз чанд вақт доред?',
      ru: 'Сколько времени в день у вас есть?',
      en: 'How much time per day do you have?',
    },
    options: [
      { value: '20', label: { tg: '15–20 дақиқа', ru: '15–20 минут', en: '15–20 minutes' } },
      {
        value: '45',
        label: { tg: 'Тақрибан 45 дақиқа', ru: 'Около 45 минут', en: 'About 45 minutes' },
      },
      { value: '90', label: { tg: '1–1,5 соат', ru: '1–1,5 часа', en: '1–1.5 hours' } },
      {
        value: '180',
        label: { tg: '3 соат ва зиёд', ru: '3 часа и больше', en: '3 hours or more' },
      },
    ],
  },
  {
    id: 'days',
    question: {
      tg: 'Дар як ҳафта чанд рӯз мехонед?',
      ru: 'Сколько дней в неделю будете учиться?',
      en: 'How many days a week will you study?',
    },
    options: [
      { value: '3', label: { tg: '3 рӯз', ru: '3 дня', en: '3 days' } },
      { value: '5', label: { tg: '5 рӯз', ru: '5 дней', en: '5 days' } },
      { value: '6', label: { tg: '6 рӯз', ru: '6 дней', en: '6 days' } },
      { value: '7', label: { tg: 'Ҳар рӯз', ru: 'Каждый день', en: 'Every day' } },
    ],
  },
  {
    id: 'style',
    question: {
      tg: 'Чӣ тавр беҳтар мефаҳмед?',
      ru: 'Как вам легче понимать?',
      en: 'How do you learn best?',
    },
    options: [
      {
        value: 'read',
        label: { tg: 'Хондан ва мисол', ru: 'Читать с примерами', en: 'Reading with examples' },
      },
      {
        value: 'practice',
        label: { tg: 'Фавран кор кардан', ru: 'Сразу делать руками', en: 'Hands-on right away' },
      },
      { value: 'game', label: { tg: 'Бозӣ ва тест', ru: 'Игры и тесты', en: 'Games and quizzes' } },
      {
        value: 'talk',
        label: { tg: 'Савол додан ба ментор', ru: 'Спрашивать наставника', en: 'Asking a mentor' },
      },
    ],
  },
  {
    id: 'claimedLevel',
    question: {
      tg: 'Дар ин самт чӣ қадар таҷриба доред?',
      ru: 'Какой у вас опыт в выбранном направлении?',
      en: 'How much experience do you have in this area?',
    },
    options: [
      {
        value: 'beginner',
        label: { tg: 'Нав оғоз мекунам', ru: 'Только начинаю', en: 'I’m just starting' },
      },
      {
        value: 'middle',
        label: { tg: 'Асосҳоро медонам', ru: 'Знаю основы', en: 'I know the basics' },
      },
      {
        value: 'advanced',
        label: {
          tg: 'Мустақилона лоиҳаҳо анҷом додаам',
          ru: 'Самостоятельно делал проекты',
          en: 'I’ve completed projects independently',
        },
      },
    ],
  },
  {
    id: 'deadline',
    question: {
      tg: 'Дар кадом муддат натиҷа мехоҳед?',
      ru: 'За какой срок хотите результат?',
      en: 'When do you want results?',
    },
    options: [
      { value: '1', label: { tg: '1 моҳ', ru: '1 месяц', en: '1 month' } },
      { value: '3', label: { tg: '3 моҳ', ru: '3 месяца', en: '3 months' } },
      { value: '6', label: { tg: '6 моҳ', ru: '6 месяцев', en: '6 months' } },
      { value: '0', label: { tg: 'Шитоб надорам', ru: 'Не спешу', en: 'No rush' } },
    ],
  },
  {
    id: 'interview',
    question: {
      tg: 'Тайёрӣ ба интервью лозим аст?',
      ru: 'Нужна подготовка к собеседованию?',
      en: 'Do you need interview preparation?',
    },
    options: [
      {
        value: 'yes',
        label: { tg: 'Бале, ҳар ҳафта', ru: 'Да, каждую неделю', en: 'Yes, every week' },
      },
      { value: 'later', label: { tg: 'Баъдтар', ru: 'Позже', en: 'Later' } },
      { value: 'no', label: { tg: 'Не', ru: 'Нет', en: 'No' } },
    ],
  },
];

/** Spanish text of every question and answer, by question id and answer value. */
const SPANISH: Record<ActiveQuestionId, { question: string; options: Record<string, string> }> = {
  goal: {
    question: '¿Cuál es tu objetivo principal?',
    options: {
      job: 'Conseguir un trabajo como desarrollador',
      freelance: 'Freelance y clientes',
      own: 'Mi propio proyecto o negocio',
      curious: 'Solo tengo curiosidad',
    },
  },
  direction: {
    question: '¿Qué ruta te interesa más?',
    options: {
      frontend: 'Sitios web e interfaces (Frontend)',
      backend: 'Servidores y bases de datos (Backend)',
      mobile: 'Aplicaciones móviles',
      data: 'Datos e IA',
      design: 'Diseño (UX/UI)',
      business: 'Marketing y negocios',
      unknown: 'Aún no lo sé',
    },
  },
  computer: {
    question: '¿Qué tal te manejas con el ordenador?',
    options: {
      new: 'Me cuesta: los archivos y las carpetas son nuevos para mí',
      ok: 'Normal',
      good: 'Con soltura, instalo programas yo mismo',
    },
  },
  coded: {
    question: '¿Has escrito código alguna vez?',
    options: {
      never: 'Nunca',
      little: 'Un poco, con vídeos o un curso',
      yes: 'Sí, con regularidad',
    },
  },
  html: {
    question: '¿Cuánto sabes de HTML y CSS?',
    options: {
      none: 'No sé nada',
      basic: 'Conozco lo básico',
      good: 'Lo sé bien, hice un proyecto',
    },
  },
  javascript: {
    question: '¿Cuánto sabes de JavaScript?',
    options: {
      none: 'No sé nada',
      basic: 'Conozco lo básico',
      good: 'Lo sé bien, hice un proyecto',
    },
  },
  react: {
    question: '¿Cuánto sabes de React?',
    options: {
      none: 'No sé nada',
      basic: 'Conozco lo básico',
      good: 'Lo sé bien, hice un proyecto',
    },
  },
  device: {
    question: '¿En qué vas a estudiar?',
    options: { computer: 'Ordenador o portátil', phone: 'Solo el móvil' },
  },
  minutes: {
    question: '¿Cuánto tiempo tienes al día?',
    options: {
      '20': '15–20 minutos',
      '45': 'Unos 45 minutos',
      '90': '1–1,5 horas',
      '180': '3 horas o más',
    },
  },
  days: {
    question: '¿Cuántos días a la semana vas a estudiar?',
    options: { '3': '3 días', '5': '5 días', '6': '6 días', '7': 'Todos los días' },
  },
  style: {
    question: '¿Cómo aprendes mejor?',
    options: {
      read: 'Leyendo con ejemplos',
      practice: 'Practicando de inmediato',
      game: 'Con juegos y pruebas',
      talk: 'Preguntando a un mentor',
    },
  },
  claimedLevel: {
    question: '¿Cuánta experiencia tienes en esta área?',
    options: {
      beginner: 'Estoy empezando',
      middle: 'Conozco lo básico',
      advanced: 'He completado proyectos por mi cuenta',
    },
  },
  deadline: {
    question: '¿En cuánto tiempo quieres ver resultados?',
    options: { '1': '1 mes', '3': '3 meses', '6': '6 meses', '0': 'Sin prisa' },
  },
  language: {
    question: '¿En qué idioma quieres continuar?',
    options: { tg: 'Tayiko', ru: 'Ruso', en: 'Inglés', es: 'Español' },
  },
  interview: {
    question: '¿Necesitas prepararte para entrevistas?',
    options: { yes: 'Sí, cada semana', later: 'Más adelante', no: 'No' },
  },
};

export const ONBOARDING_QUESTIONS: ActiveQuestion[] = BASE_QUESTIONS.map((item) => {
  const spanish = SPANISH[item.id];
  return {
    ...item,
    question: { ...item.question, es: spanish.question },
    options: item.options.map((option) => ({
      ...option,
      label: { ...option.label, es: spanish.options[option.value] },
    })),
  };
});
