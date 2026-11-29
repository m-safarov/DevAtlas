'use client';

import type { PracticeAccess } from '@/lib/billing/practice-access';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

export const PRACTICE_LOCK_COPY: Record<
  InterfaceLocale,
  { title: string; loading: string; note: string }
> = {
  ru: {
    title: 'Не удалось загрузить практику',
    loading: 'Загружаем практику…',
    note: 'Без практики день всё равно можно завершить.',
  },
  tg: {
    title: 'Бор кардани машқ муяссар нашуд',
    loading: 'Машқ бор мешавад…',
    note: 'Бе практика ҳам рӯзро анҷом додан мумкин аст.',
  },
  en: {
    title: 'Could not load practice',
    loading: 'Loading practice…',
    note: 'You can still finish the day without the practice.',
  },
  es: {
    title: 'No se pudo cargar la práctica',
    loading: 'Cargando la práctica…',
    note: 'Puedes terminar el día sin la práctica.',
  },
};

/** Loading and error states for the practice payload. */
export function PracticeLock({ access }: { access: Exclude<PracticeAccess, 'open'> }) {
  const language = useLearningStore((state) => state.language);
  const copy = PRACTICE_LOCK_COPY[language];

  if (access === 'loading')
    return (
      <div
        role="status"
        aria-busy="true"
        className="grid gap-3 rounded-2xl border border-border bg-muted/40 p-5"
      >
        <span className="sr-only">{copy.loading}</span>
        <span aria-hidden="true" className="h-4 w-2/5 animate-pulse rounded bg-muted" />
        <span aria-hidden="true" className="h-24 w-full animate-pulse rounded-xl bg-muted" />
      </div>
    );

  return (
    <div role="alert" className="grid gap-2 rounded-2xl border border-border bg-muted/40 p-5">
      <p className="font-medium text-foreground">{copy.title}</p>
      <p className="text-sm text-muted-foreground">{copy.note}</p>
    </div>
  );
}
