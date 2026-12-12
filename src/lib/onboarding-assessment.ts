import type { OnboardingAnswers } from './onboarding-questions';
import {
  PLACEMENT_BANK,
  placementDirection,
  scorePlacement,
  type PlacementDirection,
  type PlacementQuestion,
  type PlacementResult,
} from './placement';
import { t } from './placement-types';
import type { CourseId } from './courses/ids';
import type { OnboardingCourseQuestion } from './onboarding-course-assessment-types';
import type { PlacementLevel } from './placement-types';

export const UNSURE_OPTION = 3;

const FOUNDATION_QUESTIONS: Record<PlacementDirection, PlacementQuestion> = {
  frontend: {
    id: 'fe-start',
    tier: 1,
    question: t(
      'Барои иваз кардани ранги матни вебсаҳифа аз чӣ истифода мебаред?',
      'Чем меняют цвет текста на веб-странице?',
      'What changes text color on a web page?',
    ),
    options: [
      t('CSS', 'CSS', 'CSS'),
      t('SQL', 'SQL', 'SQL'),
      t('Git', 'Git', 'Git'),
    ],
    correctIndex: 0,
  },
  backend: {
    id: 'be-start',
    tier: 1,
    question: t(
      'Барои нигоҳ доштани фармоишҳо баъд аз бозоғозии сервер чӣ мувофиқ аст?',
      'Где хранить заказы, чтобы они сохранились после перезапуска сервера?',
      'Where should orders be stored to survive a server restart?',
    ),
    options: [
      t('Дар тағйирёбанда', 'В переменной', 'In a variable'),
      t('Дар пойгоҳи додаҳо', 'В базе данных', 'In a database'),
      t('Дар ранги тугма', 'В цвете кнопки', 'In the button color'),
    ],
    correctIndex: 1,
  },
  mobile: {
    id: 'mo-start',
    tier: 1,
    question: t(
      'Пеш аз нашр истифодаи барномаро дар телефони хурд чӣ гуна месанҷед?',
      'Как проверить удобство приложения на маленьком телефоне до выпуска?',
      'How would you check usability on a small phone before release?',
    ),
    options: [
      t(
        'Номи барномаро иваз мекунам',
        'Переименую приложение',
        'Rename the app',
      ),
      t(
        'Танҳо нишонаи барномаро мебинам',
        'Посмотрю только на значок',
        'Look only at the app icon',
      ),
      t(
        'Супориши асосиро дар экрани хурд иҷро мекунам',
        'Выполню основную задачу на маленьком экране',
        'Try the main task on a small screen',
      ),
    ],
    correctIndex: 2,
  },
  data: {
    id: 'da-start',
    tier: 1,
    question: t(
      'Ҳангоми ҳисоб кардани мизоҷон сатри якхелаи такрорӣ чӣ таъсир дорад?',
      'Как повлияет точный дубль строки на подсчёт строк с клиентами?',
      'How does an exact duplicate affect a count of customer rows?',
    ),
    options: [
      t(
        'Сатрро ду бор ҳисоб мекунем',
        'Строка считается дважды',
        'The row is counted twice',
      ),
      t('Шумора кам мешавад', 'Число уменьшается', 'The count goes down'),
      t(
        'Шумора тағйир намеёбад',
        'Число не меняется',
        'The count stays the same',
      ),
    ],
    correctIndex: 0,
  },
  design: {
    id: 'de-start',
    tier: 1,
    question: t(
      'Чӣ нишон медиҳад, ки корбар метавонад фармоиш диҳад?',
      'Что поможет проверить, может ли пользователь оформить заказ?',
      'How can you check whether a user can place an order?',
    ),
    options: [
      t(
        'Рангҳои дӯстдоштаи худро интихоб мекунем',
        'Выбрать любимые цвета',
        'Pick your favorite colors',
      ),
      t(
        'Аз корбар хоҳиш мекунем, ки бо прототип фармоиш диҳад',
        'Попросить пользователя оформить заказ на прототипе',
        'Ask the user to place an order using the prototype',
      ),
      t(
        'Шумораи экранҳоро ҳисоб мекунем',
        'Посчитать экраны',
        'Count the screens',
      ),
    ],
    correctIndex: 1,
  },
  business: {
    id: 'bu-start',
    tier: 1,
    question: t(
      'Кадоме аз инҳо даромад аз фурӯш аст?',
      'Что из этого относится к выручке?',
      'Which of these counts as sales revenue?',
    ),
    options: [
      t('Пардохти иҷора', 'Плата за аренду', 'Rent paid'),
      t('Музди кормандон', 'Зарплаты сотрудников', 'Staff wages'),
      t(
        'Маблағ аз фурӯши мол',
        'Деньги от продажи товаров',
        'Money from selling products',
      ),
    ],
    correctIndex: 2,
  },
};

export function onboardingAssessmentDirection(answers: OnboardingAnswers): PlacementDirection {
  if ((!answers.direction || answers.direction === 'unknown') && answers.goal === 'own') {
    return 'business';
  }
  return placementDirection(answers.direction);
}

export function onboardingAssessmentQuestions(
  direction: PlacementDirection,
  claimedLevel: string | undefined,
): PlacementQuestion[] {
  const bank = [...PLACEMENT_BANK[direction]];

  if (claimedLevel === 'advanced') return bank.sort((a, b) => b.tier - a.tier);
  if (claimedLevel === 'middle') return bank;
  // An extra foundations item lets new learners show what they know before advanced placement.
  return [...bank.slice(0, -1), FOUNDATION_QUESTIONS[direction]];
}

export interface AssessmentReview {
  item: PlacementQuestion | OnboardingCourseQuestion;
  selected: number;
}

export interface OnboardingAssessment extends Pick<PlacementResult, 'correct' | 'courseId' | 'level'> {
  total: number;
  review: AssessmentReview[];
  assessedCourseId?: CourseId;
}

export function scoreOnboardingAssessment(
  answers: OnboardingAnswers,
  submitted: Readonly<Record<string, number>>,
): OnboardingAssessment | null {
  const direction = onboardingAssessmentDirection(answers);
  const questions = onboardingAssessmentQuestions(direction, answers.claimedLevel);
  const selections = questions.flatMap((item) => {
    const selected = submitted[item.id];
    return Object.hasOwn(submitted, item.id) &&
      Number.isInteger(selected) &&
      selected >= 0 &&
      selected <= UNSURE_OPTION
      ? [{ item, selected }]
      : [];
  });
  if (!selections.length) return null;

  const placement = scorePlacement(
    direction,
    Object.fromEntries(selections.map(({ item, selected }) => [item.id, selected])),
  );
  return {
    ...placement,
    correct: selections.filter(({ item, selected }) => selected === item.correctIndex).length,
    total: selections.length,
    review: selections,
  };
}

export function scoreCourseAssessment(
  courseId: CourseId,
  prerequisite: CourseId | null,
  claimedLevel: PlacementLevel,
  questions: OnboardingCourseQuestion[],
  answers: Readonly<Record<string, number>>,
): OnboardingAssessment {
  const review = questions.map((item) => {
    const selected = answers[item.id];
    return {
      item,
      selected: Number.isInteger(selected) && selected >= 0 && selected < item.options.length
        ? selected
        : UNSURE_OPTION,
    };
  });
  const correct = review.filter(({ item, selected }) => item.correctIndex === selected).length;
  const total = questions.length;
  const confirmed = correct >= total - 1;
  const level = confirmed ? claimedLevel : claimedLevel === 'advanced' && correct >= 3 ? 'middle' : 'beginner';

  // CSS follows HTML in the published curriculum. An exact score suggests the next course,
  // while a missed question keeps the learner on the current foundations.
  const nextCourse = courseId === 'html' && total >= 5 && correct === total ? 'css' : courseId;

  return {
    courseId: confirmed ? nextCourse : prerequisite ?? courseId,
    assessedCourseId: courseId,
    correct,
    total,
    level,
    review,
  };
}
