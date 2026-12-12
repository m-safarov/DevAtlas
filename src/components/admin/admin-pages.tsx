'use client';
import { useState } from 'react';
import Link from 'next/link';
import { COURSE_IDS } from '@/lib/courses/ids';
import { courseDisplayName } from '@/lib/catalog-copy';
import { dateTime } from './admin-api';
import { ResourceStatus, useAdminResource } from './admin-resource';
import AuditLog from './audit-log';
import styles from './admin.module.css';

function ContentHistory() {
  const [page, setPage] = useState(1);
  const { data, error } = useAdminResource<{
    items: {
      course_id: string;
      record_id: string;
      revision: number;
      operation: string;
      actor_id: string;
      created_at: string;
    }[];
    total: number;
    size: number;
  }>('/api/admin/content-history?page=' + page);
  return (
    <section>
      <h2>Тағйироти мавод</h2>
      {data ? (
        <>
          <ol className={styles.auditList}>
            {data.items.map((entry) => (
              <li
                key={entry.course_id + entry.record_id + entry.revision}
                className={styles.auditItem}
              >
                <Link
                  href={
                    '/admin/courses/' +
                    entry.course_id +
                    '?record=' +
                    encodeURIComponent(entry.record_id)
                  }
                >
                  {entry.course_id} · {entry.record_id} · #{entry.revision}
                </Link>
                <span>
                  {entry.operation} · {dateTime(entry.created_at)} ·{' '}
                  <Link href={'/admin/users/' + entry.actor_id}>{entry.actor_id}</Link>
                </span>
              </li>
            ))}
          </ol>
          {!data.items.length && <p>Ҳоло тағйир сабт нашудааст.</p>}
          {data.total > data.size && (
            <div className={styles.pager}>
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                Пештар
              </button>
              <span>
                {page} / {Math.ceil(data.total / data.size)}
              </span>
              <button disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>
                Баъдӣ
              </button>
            </div>
          )}
        </>
      ) : (
        <ResourceStatus error={error} />
      )}
    </section>
  );
}
const integrationLabels: Record<string, string> = {
  database: 'Пойгоҳи додаҳо',
  revisions: 'Таҳрири мавод',
  telegram: 'Telegram',
  chat: 'Чати устод',
  voice: 'Ёвари овозӣ',
  runtime: 'Муҳит',
};
const statusLabels: Record<string, string> = {
  reachable: 'Дастрас',
  unavailable: 'Дастнорас',
  configured: 'Танзим шудааст',
  missing: 'Танзим нашудааст',
  disabled: 'Хомӯш аст',
  budget_missing: 'Ҳадди хароҷот танзим нашудааст',
  local: 'Маҳаллӣ',
};

export function AdminAudit() {
  const { data, error } = useAdminResource<Record<string, string>>('/api/admin/integrations');
  return (
    <section>
      <h1>Журнал ва пайвастҳо</h1>
      <h2>Ҳолати хизматҳо</h2>
      {data ? (
        <dl>
          {Object.entries(data).map(([name, status]) => (
            <div key={name}>
              <dt>{integrationLabels[name] ?? name}</dt>
              <dd>{statusLabels[status] ?? status}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <ResourceStatus error={error} />
      )}
      <AuditLog version={0} />
      <ContentHistory />
    </section>
  );
}
export function AdminCourses() {
  const [search, setSearch] = useState('');
  const list = COURSE_IDS.filter((id) =>
    (id + ' ' + courseDisplayName(id, 'ru')).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <section>
      <h1>Курсҳо ва мавод</h1>
      <label>
        Ҷустуҷӯи курс
        <input
          type="search"
          className={styles.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <ul className={styles.courseLinks}>
        {list.map((id) => (
          <li key={id}>
            <Link href={'/admin/courses/' + id}>{courseDisplayName(id, 'ru')}</Link>
          </li>
        ))}
      </ul>
      {!list.length && <p>Курс ёфт нашуд.</p>}
    </section>
  );
}
