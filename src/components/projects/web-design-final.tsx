'use client';

import { useRef, useState } from 'react';
import { Download, Play } from 'lucide-react';
import type { WebCourse, WebDesignProject, WebStage } from '@/content/projects/web-design-finals';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';
import { gradeWebDocument } from '@/lib/projects/web-design-grading';
import { webDocument, workshopMarkup, starterFor } from '@/lib/projects/web-design-document';

const words = {
  en: {
    stages: 'Project stages',
    source: 'Your source',
    markup: 'HTML to style',
    preview: 'Page preview',
    run: 'Preview and check',
    download: 'Download my page',
    requirements: 'Checks',
    pass: 'Passed',
    fix: 'Revise',
    both: 'Both widths checked',
    waiting: 'Checking both widths…',
    pending: 'The source has changed. Run it to update the preview.',
    failed: 'The preview could not be checked. Run it again.',
    phone: 'Phone',
    desktop: 'Desktop',
  },
  ru: {
    stages: 'Этапы проекта',
    source: 'Ваш код',
    markup: 'HTML для оформления',
    preview: 'Предпросмотр страницы',
    run: 'Показать и проверить',
    download: 'Скачать мою страницу',
    requirements: 'Проверки',
    pass: 'Пройдено',
    fix: 'Исправьте',
    both: 'Проверены обе ширины',
    waiting: 'Проверяем обе ширины…',
    pending: 'Код изменён. Обновите предпросмотр кнопкой проверки.',
    failed: 'Не удалось проверить предпросмотр. Повторите запуск.',
    phone: 'Телефон',
    desktop: 'Компьютер',
  },
  tg: {
    stages: 'Марҳилаҳои лоиҳа',
    source: 'Коди шумо',
    markup: 'HTML барои ороиш',
    preview: 'Пешнамоиши саҳифа',
    run: 'Намоиш ва санҷиш',
    download: 'Боргирии саҳифаи ман',
    requirements: 'Санҷишҳо',
    pass: 'Гузашт',
    fix: 'Ислоҳ кунед',
    both: 'Ҳар ду паҳно санҷида шуд',
    waiting: 'Ҳар ду паҳно санҷида мешавад…',
    pending: 'Код тағйир ёфт. Барои нав кардани пешнамоиш онро санҷед.',
    failed: 'Пешнамоиш санҷида нашуд. Аз нав санҷед.',
    phone: 'Телефон',
    desktop: 'Компютер',
  },
};

type Run = { id: number; code: string; html: string };
const widths = [360, 800] as const;
const keyFor = (courseId: WebCourse, id: string) => 'course-final/' + courseId + '/' + id;

function PreviewPanels({
  stage,
  locale,
  run,
  onGrade,
}: {
  stage: WebStage;
  locale: ActiveInterfaceLocale;
  run: Run;
  onGrade: (result: boolean[] | null) => void;
}) {
  const [width, setWidth] = useState<360 | 800>(360);
  const results = useRef(new Map<number, boolean[]>());
  const copy = words[locale];
  function loaded(iframe: HTMLIFrameElement, width: number) {
    try {
      const { contentDocument, contentWindow } = iframe;
      if (!contentDocument || !contentWindow) throw new Error('preview');
      // Bare fragments in srcdoc resolve against the embedding page.
      for (const link of contentDocument.querySelectorAll('a[href^="#"], area[href^="#"]')) {
        const hash = link.getAttribute('href') ?? '#';
        link.addEventListener('click', (event) => {
          event.preventDefault();
          contentWindow.location.hash = hash;
        });
      }
      if (run.id === 0) return;
      const checks = gradeWebDocument(contentDocument, stage.id, width);
      results.current.set(width, checks);
      if (results.current.size === widths.length) {
        onGrade(
          checks.map((_, index) => widths.every((size) => results.current.get(size)?.[index])),
        );
      }
    } catch {
      if (run.id > 0) onGrade(null);
    }
  }
  return (
    <section aria-label={copy.preview} className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base font-semibold">{copy.preview}</h3>
        <div className="flex flex-wrap gap-1">
          {widths.map((size) => (
            <button
              className={'button ' + (width === size ? 'primary' : 'subtle')}
              type="button"
              key={size}
              aria-pressed={width === size}
              onClick={() => setWidth(size)}
            >
              {size === 360 ? copy.phone : copy.desktop} · {size} px
            </button>
          ))}
        </div>
      </div>
      <div className="relative max-w-full overflow-hidden rounded-lg border border-border bg-muted">
        {widths.map((size) => (
          <div
            key={size}
            aria-hidden={width !== size}
            className={
              width === size
                ? 'max-w-full overflow-x-auto'
                : 'pointer-events-none absolute top-0 -left-[10000px]'
            }
            inert={width !== size}
          >
            <iframe
              title={copy.preview + ' · ' + size + ' px'}
              sandbox="allow-same-origin"
              referrerPolicy="no-referrer"
              className="block border-0 bg-white"
              style={{ width: size, maxWidth: 'none', height: 320 }}
              srcDoc={run.html}
              onLoad={(e) => loaded(e.currentTarget, size)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function Stage({
  courseId,
  stage,
  locale,
}: {
  courseId: WebCourse;
  stage: WebStage;
  locale: ActiveInterfaceLocale;
}) {
  const key = keyFor(courseId, stage.id);
  const draft = useLearningStore((s) => s.drafts[key]);
  const save = useLearningStore((s) => s.saveDraft);
  const code = draft ?? starterFor(courseId, stage, locale);
  const [run, setRun] = useState<Run>(() => ({
    id: 0,
    code,
    html: webDocument(courseId, stage, locale, code),
  }));
  const [report, setReport] = useState<boolean[] | 'error' | null>(null);
  const copy = words[locale];
  const stale = run.code !== code;
  function check() {
    setReport(null);
    setRun({ id: run.id + 1, code, html: webDocument(courseId, stage, locale, code) });
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([webDocument(courseId, stage, locale, code)], { type: 'text/html;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = courseId + '-' + stage.id + '.html';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <article className="min-w-0 space-y-4">
      <h2 className="m-0 text-2xl font-semibold">{stage.title[locale]}</h2>
      <p className="max-w-prose leading-7">{stage.task[locale]}</p>
      {courseId === 'css' && (
        <details>
          <summary>{copy.markup}</summary>
          <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-muted p-3 text-xs" dir="ltr">
            {workshopMarkup(stage, locale)}
          </pre>
        </details>
      )}
      <label className="block font-semibold">
        {copy.source} · {courseId.toUpperCase()}
        <textarea
          className="mt-2 block w-full rounded-lg border border-border bg-background p-3 font-mono text-sm font-normal"
          rows={10}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          maxLength={32000}
          value={code}
          onChange={(e) => save(key, e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="button primary" onClick={check} type="button">
          <Play size={16} aria-hidden="true" />
          {copy.run}
        </button>
        <button className="button subtle" onClick={download} type="button" disabled={!code.trim()}>
          <Download size={16} aria-hidden="true" />
          {copy.download}
        </button>
      </div>
      <PreviewPanels
        key={run.id}
        run={run}
        locale={locale}
        stage={stage}
        onGrade={(grade) => {
          setReport(grade ?? 'error');
          if (grade && grade.length === stage.checks.length && grade.every(Boolean)) {
            save(key + '/passed', run.code);
          }
        }}
      />
      <div role="status" aria-live="polite">
        <h3 className="text-base font-semibold">{copy.requirements}</h3>
        {stale ? (
          <p>{copy.pending}</p>
        ) : report === 'error' ? (
          <p>{copy.failed}</p>
        ) : Array.isArray(report) ? (
          <p>
            {copy.both} ·{' '}
            <strong>
              {report.filter(Boolean).length}/{stage.checks.length}
            </strong>
          </p>
        ) : run.id > 0 ? (
          <p>{copy.waiting}</p>
        ) : null}
        <ul className="space-y-1 pl-5">
          {stage.checks.map((criterion, i) => (
            <li key={i}>
              {!stale && Array.isArray(report) && (
                <strong>{report[i] ? copy.pass : copy.fix} · </strong>
              )}
              {criterion[locale]}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function WebDesignFinal({
  courseId,
  project,
  initialStage = 0,
}: {
  courseId: WebCourse;
  project: WebDesignProject;
  initialStage?: number;
}) {
  const locale = useLearningStore((s) => s.language);
  const drafts = useLearningStore((s) => s.drafts);
  const [index, select] = useState(initialStage);
  const stage = project.steps[index];
  return (
    <div className="min-w-0 space-y-5">
      <nav aria-label={words[locale].stages} className="flex flex-wrap gap-2">
        {project.steps.map((s, i) => {
          const id = keyFor(courseId, s.id);
          const done =
            Boolean(drafts[id + '/passed']) &&
            drafts[id + '/passed'] === (drafts[id] ?? starterFor(courseId, s, locale));
          return (
            <button
              type="button"
              key={s.id}
              className={'button ' + (index === i ? 'primary' : 'subtle')}
              onClick={() => select(i)}
              aria-pressed={index === i}
            >
              {i + 1}. {s.title[locale]}
              {done ? ' ✓' : ''}
            </button>
          );
        })}
      </nav>
      <Stage
        key={courseId + '/' + stage.id + '/' + locale}
        courseId={courseId}
        stage={stage}
        locale={locale}
      />
    </div>
  );
}
