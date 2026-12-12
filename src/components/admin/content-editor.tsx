'use client';
import { INTERFACE_LANGUAGE_NAMES, LOCALES } from '@/lib/locale';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAdminCall, dateTime, errorText } from './admin-api';
import { useAdminResource, ResourceStatus } from './admin-resource';
import styles from './admin.module.css';

type Fields = Record<string, string>;
const fieldNames: Record<string, string> = {
  title: 'Унвон',
  summary: 'Хулоса',
  description: 'Тавсиф',
  section: 'Бахш',
  sections: 'Бахш',
  body: 'Матн',
  text: 'Матн',
  practice: 'Амалия',
  task: 'Супориш',
  criteria: 'Меъёр',
  hint: 'Ишора',
  hints: 'Ишораҳо',
  referenceAnswer: 'Намунаи ҷавоб',
  questions: 'Савол',
  question: 'Матни савол',
  answer: 'Ҷавоб',
  options: 'Вариант',
  interview: 'Мусоҳиба',
  explanation: 'Шарҳ',
  output: 'Натиҷа',
};
function fieldLabel(key: string) {
  return key
    .split('.')
    .map((part) =>
      /^\d+$/.test(part) ? String(Number(part) + 1) : (fieldNames[part] ?? part.toUpperCase()),
    )
    .join(' · ');
}
type Material = {
  records: { id: string; title: string; day?: number }[];
  id: string;
  title: string;
  base: string;
  expected: number;
  fields: Fields;
  overrides: Fields;
  canEdit: boolean;
  sourceChanged: boolean;
  history: { revision: number; operation: string; created_at: string; actor_id: string }[];
};
const kinds: Record<string, string> = {
  course: 'Курс',
  lesson: 'Дарс',
  practice: 'Амалия',
  quiz: 'Санҷиш',
};
const actions: Record<string, string> = {
  save: 'Сабт шуд',
  publish: 'Нашр шуд',
  restore: 'Барқарор шуд',
};
function EditMaterial({
  data,
  path,
  courseId,
  reload,
}: {
  data: Material;
  path: string;
  courseId: string;
  reload: (message: string) => void;
}) {
  const router = useRouter();
  const adminCall = useAdminCall();
  const [changes, setChanges] = useState<Fields>({});
  const languages = LOCALES.filter((lang) =>
    Object.keys(data.fields).some((key) => key.endsWith('.' + lang)),
  );
  const [language, setLanguage] = useState<string>(languages.includes('ru') ? 'ru' : languages[0]);
  const [preview, setPreview] = useState<Fields>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [restore, setRestore] = useState(0);
  const working = useRef(false);
  const all = { ...data.fields, ...changes };
  const visible = Object.keys(all).filter((key) => key.endsWith('.' + language));
  async function run(action: 'preview' | 'save' | 'publish' | 'restore') {
    if (working.current) return;
    if (
      (action === 'publish' || action === 'restore') &&
      !window.confirm(
        action === 'publish'
          ? 'Ин таҳрир ба донишҷӯён нашр шавад?'
          : 'Ин нусха барои донишҷӯён барқарор шавад?',
      )
    )
      return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await adminCall<{ fields?: Fields }>(path, {
        method: 'POST',
        body: {
          record: data.id,
          base: data.base,
          expected: data.expected,
          action,
          fields: action === 'restore' ? {} : { ...data.overrides, ...changes },
          ...(action === 'restore' ? { restore } : {}),
        },
      });
      if (action === 'preview') setPreview(result.fields);
      else reload(actions[action]);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  return (
    <div className={styles.editorPanel}>
      <div className={styles.editorSelectors}>
        <label>
          Мавод
          <select
            className={styles.select}
            value={data.id}
            disabled={busy}
            onChange={(event) => {
              if (
                Object.keys(changes).length &&
                !window.confirm('Таҳрири сабтнашударо тарк мекунед?')
              )
                return;
              router.push(
                '/admin/courses/' + courseId + '?record=' + encodeURIComponent(event.target.value),
              );
            }}
          >
            {data.records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.day ? r.day + ' · ' : ''}
                {kinds[r.id.split('/')[0]]} · {r.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Забони мавод
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className={styles.select}
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {INTERFACE_LANGUAGE_NAMES[lang]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data.sourceChanged && (
        <p role="alert">Манбаи аслӣ нав шуд. Пеш аз нашр нусхаи ҳозираро санҷед.</p>
      )}
      {!data.canEdit && <p>Барои таҳрир ҳуқуқи соҳиб лозим аст.</p>}
      <div className={styles.editorBody}>
        <div className={styles.editorDraft}>
          <h2>{data.title}</h2>
          <div className={styles.editorFields}>
            {visible.map((key) => (
              <label key={key}>
                {fieldLabel(key)}
                <textarea
                  aria-label={fieldLabel(key)}
                  readOnly={busy || !data.canEdit}
                  value={all[key]}
                  rows={all[key].length > 180 ? 4 : 2}
                  maxLength={32000}
                  onChange={(e) => {
                    setChanges((old) => ({ ...old, [key]: e.target.value }));
                    setPreview(undefined);
                  }}
                />
              </label>
            ))}
          </div>
          {data.canEdit && (
            <div className={styles.editorActions}>
              <button className="button subtle" disabled={busy} onClick={() => run('preview')}>
                Пешнамоиш
              </button>
              <button className="button subtle" disabled={busy} onClick={() => run('save')}>
                Сабти лоиҳа
              </button>
              <button
                className="button primary"
                disabled={busy || !preview}
                onClick={() => run('publish')}
              >
                Нашр кардан
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          {error && (
            <button className="button subtle" onClick={() => reload('')}>
              Боркунии нусхаи охирин
            </button>
          )}
        </div>
        {preview && (
          <article aria-label="Пешнамоиш" className={styles.editorPreview} tabIndex={0}>
            <h2>Пешнамоиш</h2>
            {visible.map((key) => (
              <div key={key}>
                <small>{fieldLabel(key)}</small>
                <p className="whitespace-pre-wrap">{preview[key]}</p>
              </div>
            ))}
          </article>
        )}
      </div>
      <section className={styles.editorHistory}>
        <h2>Таърихи таҳрир</h2>
        {!data.history.length && <p>Ҳоло нусхаи сабтшуда нест.</p>}
        {data.history.length > 0 && (
          <>
            <ol>
              {data.history.map((h) => (
                <li key={h.revision}>
                  #{h.revision} · {actions[h.operation]} · {dateTime(h.created_at)} · {h.actor_id}
                </li>
              ))}
            </ol>
            {data.canEdit && (
              <div className={styles.editorRestore}>
                <label>
                  Нусха
                  <select value={restore} onChange={(e) => setRestore(Number(e.target.value))}>
                    <option value={0}>Маводи аслӣ</option>
                    {data.history.map((h) => (
                      <option value={h.revision} key={h.revision}>
                        #{h.revision}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button subtle" disabled={busy} onClick={() => run('restore')}>
                  Барқарор ва нашр кардан
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
export function ContentEditor({ path, courseId }: { path: string; courseId: string }) {
  const [version, setVersion] = useState(0),
    [message, setMessage] = useState('');
  const { data, error } = useAdminResource<Material>(path, version);
  return (
    <section className={styles.editor}>
      <Link href="/admin/courses" className="back-link">
        Ҳамаи курсҳо
      </Link>
      <h1>Таҳрири мавод</h1>
      {message && <p role="status">{message}</p>}
      {data ? (
        <EditMaterial
          key={version}
          data={data}
          path={path}
          courseId={courseId}
          reload={(message) => {
            setMessage(message);
            setVersion((v) => v + 1);
          }}
        />
      ) : (
        <ResourceStatus error={error} />
      )}
    </section>
  );
}
