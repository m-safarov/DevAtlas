'use client';
import { AlarmClock, Layers, ShieldAlert } from 'lucide-react';
import { useLearningStore } from '@/stores/learning-store';

const t = (ru: string, tg: string, en: string) => ({
  ru,
  tg,
  en,
});
export const REVIEW_COPY = {
  // One page: revision and weak topics together. "weak" and "revision" stay as the old page titles.
  title: t('Повторение', 'Такрор', 'Review'),
  lead: t(
    'Вопросы, где вы ошиблись, и те, что пора повторить.',
    'Саволҳое, ки хато кардед ва вақти такрорашон расидааст.',
    'Questions you got wrong and ones that are due for review.',
  ),
  openDay: t('Открыть мой день', 'Кушодани рӯзи ман', 'Open my day'),
  weak: t(
    'Темы для проработки',
    'Мавзӯъҳо барои такмил',
    'Topics to work on',
  ),
  revision: t(
    'Повторение по результатам',
    'Такрор аз рӯйи натиҷаҳо',
    'Review from your results',
  ),
  note: t(
    'Здесь учитываются сохранённые ответы и сроки повторения. Результаты обычного теста и самооценка не являются подтверждённым освоением курса.',
    'Дар ин ҷо ҷавобҳои сабтшуда ва муҳлати такрор ба ҳисоб гирифта мешаванд. Натиҷаи тести одӣ ва худбаҳодиҳӣ азхудкунии тасдиқшудаи курс нестанд.',
    'This uses saved answers and scheduled review dates. Ordinary quiz results and self ratings do not certify course mastery.',
  ),
  empty: t(
    'Пока нет тем с ошибками или наступившим повторением. Пройдите тест изученного урока — здесь появятся ваши результаты.',
    'Ҳоло мавзӯи хато ё такрори муҳлатрасида нест. Тести дарси омӯхтаро гузаред — натиҷаҳо дар ин ҷо пайдо мешаванд.',
    'No mistakes or due reviews yet. Take a quiz for a lesson you studied to build your review plan.',
  ),
  wrong: t('Ошибки', 'Хатоҳо', 'Mistakes'),
  due: t('Срок повторения наступил', 'Муҳлати такрор расид', 'Due for review'),
  theory: t(
    'Повторить объяснение',
    'Шарҳро такрор кунед',
    'Review explanation',
  ),
  quiz: t('Проверить снова', 'Боз санҷед', 'Check again'),
  todo: t(
    'Вопросов для повторения',
    'Саволҳо барои такрор',
    'Questions to review',
  ),
};

/** Counts of what is worth repeating, with the honest note about what review does not prove. */
export function ReviewSummary({ total, weak, due }: { total: number; weak: number; due: number }) {
  const language = useLearningStore((state) => state.language);
  const copy = (key: keyof typeof REVIEW_COPY) => REVIEW_COPY[key][language];
  return (
    <div className="grid gap-2">
      <p className="text-[15px] text-muted-foreground">{copy('lead')}</p>
      <p role="status" className="grid gap-3 sm:grid-cols-3">
        {([
          ['todo', total, Layers],
          ['wrong', weak, ShieldAlert],
          ['due', due, AlarmClock],
        ] as const).map(([key, value, Icon]) => (
          <span className="workspace-stat glass-panel" key={key} data-stat={key}>
            <Icon aria-hidden="true" />
            <span>{copy(key)}: <strong>{value}</strong></span>
          </span>
        ))}
      </p>
      <p className="text-xs leading-5 text-muted-foreground">{copy('note')}</p>
    </div>
  );
}

/** Totals over lessons that have something to repeat. */
export function reviewTotals(selected: { weak: string[]; due: string[]; reviewIds: string[] }[]) {
  return {
    total: selected.reduce((sum, lesson) => sum + lesson.reviewIds.length, 0),
    weak: selected.reduce((sum, lesson) => sum + lesson.weak.length, 0),
    due: selected.reduce((sum, lesson) => sum + lesson.due.length, 0),
  };
}
