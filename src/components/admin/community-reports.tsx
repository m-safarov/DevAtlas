'use client';

import { useEffect, useState } from 'react';
import { adminCall } from './admin-api';
import { useLearningStore } from '@/stores/learning-store';

type Report = { message_id: string; reason: 'spam' | 'abuse' | 'other'; created_at: string };
const copy = {
  tg: { heading: 'Шикоятҳо аз чат', loading: 'Боркунӣ…', empty: 'Шикоят нест.', error: 'Шикоятҳо бор нашуданд.', spam: 'Спам', abuse: 'Таҳқир', other: 'Дигар' },
  ru: { heading: 'Жалобы на сообщения', loading: 'Загрузка…', empty: 'Жалоб пока нет.', error: 'Не удалось загрузить жалобы.', spam: 'Спам', abuse: 'Оскорбление', other: 'Другое' },
  en: { heading: 'Chat reports', loading: 'Loading…', empty: 'No reports yet.', error: 'Could not load reports.', spam: 'Spam', abuse: 'Abuse', other: 'Other' },
  es: { heading: 'Denuncias del chat', loading: 'Cargando…', empty: 'Aún no hay denuncias.', error: 'No se pudieron cargar las denuncias.', spam: 'Spam', abuse: 'Abuso', other: 'Otro' },
};

export function CommunityReports() {
  const locale = useLearningStore((state) => state.language);
  const text = copy[locale];
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    adminCall<{ reports: Report[] }>('/api/admin/community-reports', undefined, controller.signal)
      .then(({ reports }) => { if (!controller.signal.aborted) setReports(reports); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);
  return (
    <section className="panel" aria-labelledby="community-reports-heading">
      <h2 id="community-reports-heading">{text.heading}</h2>
      {error && <p role="alert">{text.error}</p>}
      {!error && !reports && <p role="status">{text.loading}</p>}
      {reports?.length === 0 && <p>{text.empty}</p>}
      {reports && reports.length > 0 && <ul>
        {reports.map((item, index) => <li key={item.message_id + item.created_at + index}>
          <strong>{text[item.reason]}</strong>{' · '}
          <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString(locale)}</time>{' · '}
          <code>{item.message_id}</code>
        </li>)}
      </ul>}
    </section>
  );
}
