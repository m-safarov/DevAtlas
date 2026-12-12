'use client';

import { useOpenAdminPage } from '@/components/admin/use-open-admin-page';
import { useAccount } from '@/components/account/account-provider';
import { useLearningStore } from '@/stores/learning-store';
import type { CourseId } from '@/lib/courses/ids';

const LABEL = {
  ru: {
    edit: 'Редактировать',
    error: 'Не удалось открыть редактор. Проверьте вход и двухфакторную аутентификацию.',
  },
  en: {
    edit: 'Edit',
    error: 'Cannot open the editor. Check your sign-in and two-factor authentication.',
  },
  tg: {
    edit: 'Таҳрир кардан',
    error: 'Муҳаррир кушода нашуд. Воридшавӣ ва тасдиқи думарҳилавиро санҷед.',
  },
};

export function OwnerEditLink({
  courseId,
  day,
  month,
  record,
}: {
  courseId: CourseId;
  day?: number;
  month?: number;
  record?: string;
}) {
  const language = useLearningStore((state) => state.language);
  const { user } = useAccount();
  const params = new URLSearchParams();
  if (record) params.set('record', record);
  if (day !== undefined) params.set('day', String(day));
  if (month !== undefined) params.set('month', String(month));
  const href = `/admin/courses/${courseId}${params.size ? '?' + params : ''}` as const;
  const { state, open } = useOpenAdminPage(user?.id, href);
  if (!user) return null;

  return (
    <>
      <a
        className="text-link w-fit"
        href={href}
        aria-busy={state === 'loading'}
        onClick={(event) => {
          event.preventDefault();
          void open();
        }}
      >
        {LABEL[language].edit}
      </a>
      {state === 'error' && <p role="alert">{LABEL[language].error}</p>}
    </>
  );
}
