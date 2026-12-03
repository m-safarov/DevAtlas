'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

type Text = Record<ActiveInterfaceLocale, string>;
export type AppliedCaseData = {
  brief: Text;
  choices: { id: string; label: Text; feedback: Text }[];
  answer: string;
  apply: Text;
};
const ui = {
  en: {
    title: 'Practice a decision',
    check: 'Check my decision',
    correct: 'Decision confirmed',
    retry: 'Reconsider your choice',
    work: 'Your application',
    draft: 'Your working notes',
  },
  ru: {
    title: 'Практический кейс',
    check: 'Проверить решение',
    correct: 'Решение верное',
    retry: 'Пересмотрите решение',
    work: 'Примените решение',
    draft: 'Ваши рабочие заметки',
  },
  tg: {
    title: 'Қарори амалӣ',
    check: 'Санҷидани қарор',
    correct: 'Қарор дуруст аст',
    retry: 'Қарорро аз нав дида бароед',
    work: 'Қарорро дар амал истифода баред',
    draft: 'Қайдҳои кории шумо',
  },
};

export function AppliedCaseLink({ courseId }: { courseId: string }) {
  const locale = useLearningStore((s) => s.language);
  return (
    <Link className="button subtle my-3" href={'/courses/' + courseId + '/home?day=1#course-case'}>
      {ui[locale].title}
    </Link>
  );
}

export function AppliedCase({
  courseId,
  exercise,
}: {
  courseId: string;
  exercise: AppliedCaseData;
}) {
  const locale = useLearningStore((s) => s.language);
  const save = useLearningStore((s) => s.saveDraft);
  const key = 'course-case/' + courseId;
  const draft = useLearningStore((s) => s.drafts[key] ?? '');
  const submitted = useLearningStore((s) => s.drafts[key + '/decision'] ?? '');
  const [choice, setChoice] = useState<string | null>(null);
  const selected = choice ?? submitted;
  const checked =
    selected === submitted ? exercise.choices.find((option) => option.id === submitted) : undefined;
  const copy = ui[locale];
  return (
    <section
      id="course-case"
      className="my-5 min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="m-0 text-xl font-bold">{copy.title}</h2>
      <fieldset className="min-w-0 space-y-2 border-0 p-0">
        <legend className="mb-3 max-w-prose text-sm leading-6">{exercise.brief[locale]}</legend>
        {exercise.choices.map((option) => (
          <label
            key={option.id}
            className="flex items-start gap-3 rounded-lg border border-border px-3 py-2 text-sm leading-6"
          >
            <input
              type="radio"
              name={'course-case-' + courseId}
              checked={selected === option.id}
              onChange={() => setChoice(option.id)}
              className="mt-1.5 shrink-0"
            />
            {option.label[locale]}
          </label>
        ))}
      </fieldset>
      <button
        className="button subtle"
        type="button"
        disabled={!selected}
        onClick={() => save(key + '/decision', selected)}
      >
        {copy.check}
      </button>
      {checked && (
        <div role="status" className="space-y-1 text-sm">
          <strong>{checked.id === exercise.answer ? copy.correct : copy.retry}</strong>
          <p>{checked.feedback[locale]}</p>
        </div>
      )}
      {checked?.id === exercise.answer && (
        <div className="space-y-2 border-t border-border pt-3">
          <h3 className="m-0 text-base font-semibold">{copy.work}</h3>
          <p className="text-sm leading-6">{exercise.apply[locale]}</p>
          <label className="block text-sm">
            {copy.draft}
            <textarea
              value={draft}
              maxLength={2500}
              rows={3}
              onChange={(e) => save(key, e.target.value)}
              className="mt-2 block w-full rounded-lg border border-border bg-background p-2"
            />
          </label>
        </div>
      )}
    </section>
  );
}
