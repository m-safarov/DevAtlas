import type { InterfaceLocale } from '@/lib/locale';
const t = (ru: string, tg: string, en: string): Record<InterfaceLocale, string> => ({
  ru,
  tg,
  en,
});
export const ASSESSMENT_COPY = {
  title: t(
    'Проверьте понимание и практику',
    'Фаҳмиш ва машқро санҷед',
    'Check understanding and practice',
  ),
  goals: t(
    'После этого дня вы сможете',
    'Баъди ин рӯз шумо метавонед',
    'After this day you can',
  ),
  critical: t(
    'Обязательная проверка',
    'Санҷиши ҳатмӣ',
    'Critical check',
  ),
  submit: t(
    'Проверить ответы и мой код',
    'Ҷавобҳо ва рамзамро санҷед',
    'Check answers and my code',
  ),
  submitting: t('Проверяем…', 'Санҷида истодаем…', 'Checking…'),
  retry: t(
    'Новый вариант без штрафа',
    'Варианти нав бе ҷарима',
    'New variant, no penalty',
  ),
  hint: t('Следующая подсказка', 'Маслиҳати навбатӣ', 'Next hint'),
  correct: t('Верно', 'Дуруст', 'Correct'),
  review: t(
    'Повторите связанный фрагмент',
    'Қисми алоқамандро такрор кунед',
    'Review the related explanation',
  ),
  loading: t(
    'Загружаем задания…',
    'Супоришҳоро бор мекунем…',
    'Loading assessment…',
  ),
  error: t(
    'Проверка недоступна. Ответы не удалены; повторите запрос.',
    'Санҷиш дастрас нест. Ҷавобҳо нест нашуданд; боз кӯшиш кунед.',
    'Assessment unavailable. Your answers remain; retry.',
  ),
  mastered: t(
    'Mastered: практика, тест и обязательные вопросы пройдены',
    'Mastered: машқ, тест ва саволҳои ҳатмӣ гузаштанд',
    'Mastered: practice, quiz and critical checks passed',
  ),
  needsReview: t(
    'Нужна дополнительная практика или повторение',
    'Машқи иловагӣ ё такрор лозим аст',
    'More practice or review is needed',
  ),
  local: t(
    'Автоматическая проверка; результат локальный, без серверной аттестации.',
    'Санҷиши худкор; натиҷа маҳаллӣ аст, бе тасдиқи сервер.',
    'Automatically checked; local result, not a server attestation.',
  ),
  server: t(
    'Попытка сохранена в защищённом серверном журнале.',
    'Кӯшиш дар сабти муҳофизатшудаи сервер нигоҳ дошта шуд.',
    'Attempt saved in the protected server ledger.',
  ),
  unavailable: t(
    'Серверное сохранение не настроено или недоступно; показан только локальный результат.',
    'Сабти сервер танзим нашудааст ё дастрас нест; танҳо натиҷаи маҳаллӣ нишон дода мешавад.',
    'Server persistence is unconfigured or unavailable; only a local result is shown.',
  ),
  practice: t(
    'Проверка использует ваш текущий код в редакторе выше. Для Mastered нужны успешная практика, ≥80% и все обязательные вопросы.',
    'Санҷиш рамзи ҷории муҳаррири болоро истифода мебарад. Барои Mastered машқи дуруст, ≥80% ва ҳамаи саволҳои ҳатмӣ лозиманд.',
    'Checks use your current code in the editor above. Mastered requires passing practice, ≥80% and every critical question.',
  ),
  quiz: t('Тест', 'Тест', 'Quiz'),
  code: t(
    'Практические проверки',
    'Санҷишҳои машқ',
    'Practice checks',
  ),
  choose: t(
    'Выберите соответствие',
    'Мувофиқатро интихоб кунед',
    'Choose a match',
  ),
  restoreError: t(
    'Сохранённые ответы прочитать не удалось. Исходная запись не перезаписана.',
    'Ҷавобҳои сабтшуда хонда нашуданд. Сабти аслӣ иваз нашуд.',
    'Saved answers could not be read. The original record was not overwritten.',
  ),
  retryLoad: t('Повторить загрузку', 'Боркуниро такрор кунед', 'Retry loading'),
  ledger: t(
    'Серверных попыток',
    'Кӯшишҳои серверӣ',
    'Recorded server attempts',
  ),
  recordedMastery: t(
    'В журнале есть подтверждённое освоение этой версии урока.',
    'Дар сабт азхудкунии тасдиқшудаи ин версияи дарс ҳаст.',
    'The ledger contains mastered evidence for this lesson version.',
  ),
};
