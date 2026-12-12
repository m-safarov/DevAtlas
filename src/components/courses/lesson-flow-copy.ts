'use client';
import { courseText, type CourseText } from '@/lib/courses/schema';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

/** Text of the guided lesson flow in all supported interface languages. */
const t = (ru: string, tg: string, en: string): Record<InterfaceLocale, string> => ({
  ru,
  tg,
  en,
});
const labels = {
  learn: t('Изучите', 'Омӯзед', 'Learn'),
  understand: t('Поймите', 'Фаҳмед', 'Understand'),
  watch: t('Посмотрите', 'Бинед', 'Watch'),
  try: t(
    'Попробуйте с подсказкой',
    'Бо маслиҳат санҷед',
    'Try with guidance',
  ),
  practice: t(
    'Практикуйтесь самостоятельно',
    'Мустақилона машқ кунед',
    'Practice independently',
  ),
  test: t('Проверьте себя', 'Худро санҷед', 'Test'),
  review: t('Повторите', 'Такрор кунед', 'Review'),
  master: t('Подтвердите освоение', 'Азхудкуниро тасдиқ кунед', 'Master'),
  goals: t('Цели дня', 'Ҳадафҳои рӯз', 'Daily objectives'),
  real: t(
    'Где это пригодится',
    'Ин дар куҷо лозим мешавад',
    'A real-world use',
  ),
  route: t('Учебный маршрут', 'Масири омӯзиш', 'Learning route'),
  predict: t(
    'Сначала выберите прогноз',
    'Аввал пешгӯиро интихоб кунед',
    'Choose your prediction first',
  ),
  hint: t('Подсказка', 'Маслиҳат', 'Hint'),
  correct: t('Прогноз верный', 'Пешгӯӣ дуруст аст', 'Correct prediction'),
  retry: t('Попробуйте ещё раз', 'Боз кӯшиш кунед', 'Try again'),
  tab: t('Вкладка браузера', 'Варақаи браузер', 'Browser tab'),
  node: t(
    'Текст выбранного элемента',
    'Матни унсури интихобшуда',
    'Selected element text',
  ),
  simplified: t(
    'Упрощённое дерево элементов этого примера: служебные meta и текстовые узлы не показаны. Нажмите title, h1 или p.',
    'Дарахти содакардашудаи унсурҳои ин мисол: meta ва гиреҳҳои матнӣ нишон дода нашудаанд. title, h1 ё p-ро пахш кунед.',
    'Simplified element tree for this example: meta and text nodes are omitted. Select title, h1 or p.',
  ),
  code: t('Код документа', 'Рамзи ҳуҷҷат', 'Document code'),
  preview: t('Результат HTML', 'Натиҷаи HTML', 'HTML result'),
  challenge: t('Мини-задача', 'Масъалаи хурд', 'Mini challenge'),
  example: t(
    'Пример для самопроверки',
    'Намуна барои худсанҷӣ',
    'Self-review example',
  ),
  open: t(
    'Открыть редактор и проверку',
    'Муҳаррир ва санҷишро кушоед',
    'Open editor and assessment',
  ),
  summary: t(
    'Что нужно запомнить',
    'Чиро дар хотир нигоҳ доред',
    'What to remember',
  ),
  threshold: t(
    'Для Mastered нужны успешная проверка практики, ≥80% ответов и все обязательные вопросы. Самопроверка и этот прогноз не начисляют подтверждённое освоение. Ошибки можно исправлять без штрафа.',
    'Барои Mastered санҷиши дурусти машқ, ≥80% ҷавобҳо ва ҳамаи саволҳои ҳатмӣ лозиманд. Худсанҷӣ ва ин пешгӯӣ азхудкунии тасдиқшуда намедиҳанд. Хатоҳоро бе ҷарима ислоҳ кардан мумкин.',
    'Mastered requires passing practice, ≥80% and every critical question. Self review and this prediction do not grant verified mastery. Correct mistakes without a penalty.',
  ),
  next: t(
    'Дальше по программе',
    'Баъдан дар барнома',
    'Next in the syllabus',
  ),
  end: t(
    'Это последний урок курса. Завершите проект и проверку, затем повторите темы, в которых остались ошибки. Конец программы сам по себе не подтверждает освоение.',
    'Ин дарси охирини курс аст. Лоиҳа ва санҷишро анҷом диҳед, сипас мавзӯъҳои хато доштаро такрор кунед. Анҷоми барнома худ аз худ азхудкуниро тасдиқ намекунад.',
    'This is the final lesson. Finish the project and assessment, then review topics where you made mistakes. Reaching the end alone does not certify mastery.',
  ),
};

/** Notes for lessons whose assessment exists only in the browser. */
export const localAssessment = t(
  'Квиз и тесты здесь учебные. Объяснение и локальный Node.js-проект оцениваются отдельно как Self Reviewed. Серверной аттестации Backend пока нет; эти действия не присваивают Mastered.',
  'Квиз ва тестҳо омӯзишӣ мебошанд. Шарҳ ва лоиҳаи маҳаллии Node.js алоҳида ҳамчун Self Reviewed арзёбӣ мешаванд. Тасдиқи серверии Backend ҳоло нест; ин амалҳо Mastered намедиҳанд.',
  'The quiz and tests here are learning checks. Review explanations and the local Node.js project separately as Self Reviewed. Backend server attestation is not available yet; these actions do not grant Mastered.',
);
export const localReview = t(
  'Квиз и практика — учебные проверки. Практическую работу оцените самостоятельно: Self Reviewed не присваивает подтверждённый Mastered.',
  'Квиз ва машқ санҷиши омӯзишӣ аст. Кори амалиро худ санҷед: Self Reviewed Mastered-и тасдиқшуда намедиҳад.',
  'Quiz and practice are learning checks. Review practical work yourself: Self Reviewed does not grant verified Mastered.',
);

/** Buttons and note of the step-by-step code walkthrough. */
export const traceCopy = {
  note: t(
    'Пошаговый разбор заданного примера, не выполнение вашего кода. Для настоящего запуска следуйте инструкциям упражнения.',
    'Шарҳи қадамии мисоли додашуда, на иҷрои рамзи шумо. Барои иҷрои воқеӣ дастури машқро иҷро кунед.',
    'A step-by-step explanation of the given example, not execution of your code. Follow the exercise instructions for actual execution.',
  ),
  previous: t('Предыдущий шаг', 'Қадами пешина', 'Previous step'),
  next: t('Следующий шаг', 'Қадами оянда', 'Next step'),
};

/** Short text of the one-page day: Learn → Practice → Check, in all six interface languages. */
export const dayCopy = {
  learn: t('Изучить', 'Омӯзиш', 'Learn'),
  practice: t('Практика', 'Машқ', 'Practice'),
  check: t('Проверить', 'Санҷиш', 'Check'),
  steps: t('Шаги дня', 'Қадамҳои рӯз', 'Steps of the day'),
  nowLearn: t(
    'Начните отсюда: прочитайте урок.',
    'Аз ин ҷо оғоз кунед: дарсро хонед.',
    'Start here: read the lesson.',
  ),
  nowPractice: t(
    'Теперь сделайте задание.',
    'Акнун вазифаро иҷро кунед.',
    'Now do the task.',
  ),
  nowCheck: t(
    'Ответьте на вопросы теста.',
    'Ба саволҳои тест ҷавоб диҳед.',
    'Answer the quiz questions.',
  ),
  nowConfirm: t(
    'Всё готово. Подтвердите день.',
    'Ҳама тайёр аст. Рӯзро тасдиқ кунед.',
    'All set. Confirm the day.',
  ),
  nowDone: t(
    'День завершён. Отличная работа!',
    'Рӯз анҷом ёфт. Офарин!',
    'Day complete. Great work!',
  ),
  goals: t(
    'Цели и зачем это нужно',
    'Ҳадаф ва барои чӣ лозим аст',
    'Goals and why it matters',
  ),
  example: t('Посмотреть на примере', 'Дар мисол бинед', 'See an example'),
  guess: t('Проверьте догадку', 'Тахминро санҷед', 'Test your guess'),
  game: t('Мини-игра', 'Бозии хурд', 'Mini game'),
  warmup: t(
    'Разминка с подсказкой',
    'Машқи омодагӣ бо маслиҳат',
    'Warm-up with hints',
  ),
  noPractice: t(
    'Сегодня без практики. Переходите к проверке.',
    'Имрӯз машқ нест. Ба санҷиш гузаред.',
    'No practice today. Go to the check.',
  ),
  quiz: t('Тест дня', 'Тести рӯз', 'Quiz of the day'),
  quizScore: t('Верно', 'Дуруст', 'Correct'),
  noQuiz: t(
    'Для этого дня нет вопросов.',
    'Барои ин рӯз савол нест.',
    'No questions for this day.',
  ),
  whatIs: t('Что это?', 'Ин чист?', 'What is it?'),
  question: t('Вопрос', 'Савол', 'Question'),
  answer: t('Ответ', 'Ҷавоб', 'Answer'),
  showAnswer: t('Показать ответ', 'Ҷавобро нишон деҳ', 'Show answer'),
  sample: t('Пример', 'Мисол', 'Example'),
  result: t('Результат', 'Натиҷа', 'Result'),
  more: t('Подробнее', 'Муфассал', 'More'),
  expand: t('Открыть все', 'Ҳамаро кушодан', 'Open all'),
  collapse: t('Свернуть', 'Печондан', 'Collapse'),
  qa: t(
    'Вопросы и ответы дня',
    'Саволу ҷавобҳои рӯз',
    'Questions and answers of the day',
  ),
  ready: t(
    'Урок и практика готовы. Подтвердите день.',
    'Дарс ва машқ омодаанд. Рӯзро тасдиқ кунед.',
    'Lesson and practice are done. Confirm the day.',
  ),
};

/** Lesson text follows the content language; interface labels follow the interface language. */
export function useFlowText() {
  const language = useLearningStore((state) => state.contentLanguage),
    ui = useLearningStore((state) => state.language);
  return {
    language,
    ui,
    text: (value: CourseText) => courseText(value, language),
    label: (key: keyof typeof labels) => labels[key][ui],
  };
}

/** Text of the one-page day in the interface language. */
export function useDayCopy() {
  const ui = useLearningStore((state) => state.language);
  return (key: keyof typeof dayCopy) => dayCopy[key][ui];
}
