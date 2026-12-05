'use client';

import { useState } from 'react';
import type { NativeFinal as NativeProject } from '@/content/projects/native-finals';
import { useLearningStore } from '@/stores/learning-store';

const words = {
  en: {
    work: 'Your source file',
    pack: 'Download project and tests',
    next: 'Unzip the project. Edit the source, then run the checker in that folder. It requires Python 3 and the course runtime.',
    output: 'Open result.html to see each run, or load result.json here.',
    load: 'Open local test results',
    sample: 'Test data',
    input: 'Input',
    expected: 'Expected output',
    actual: 'Your output',
    passed: 'Passed',
    failed: 'Check again',
    invalid: 'Choose result.json generated for this project.',
    error: 'Could not download the project. Try again.',
    runtime: 'Commands used by the checker',
  },
  ru: {
    work: 'Ваш исходный файл',
    pack: 'Скачать проект и тесты',
    next: 'Распакуйте архив, отредактируйте исходник и запустите проверку в этой папке. Потребуются Python 3 и среда языка курса.',
    output: 'Откройте result.html, чтобы увидеть каждый запуск, или загрузите здесь result.json.',
    load: 'Открыть результаты локальной проверки',
    sample: 'Данные для проверки',
    input: 'Ввод',
    expected: 'Ожидаемый вывод',
    actual: 'Ваш вывод',
    passed: 'Пройдено',
    failed: 'Проверьте ещё раз',
    invalid: 'Выберите result.json, созданный для этого проекта.',
    error: 'Не удалось скачать проект. Повторите попытку.',
    runtime: 'Команды, которые выполнит проверка',
  },
  tg: {
    work: 'Файли коди шумо',
    pack: 'Боргирии лоиҳа ва санҷишҳо',
    next: 'Бойгониро кушоед, файлро таҳрир кунед ва дар ҳамон ҷузвдон санҷишро оғоз кунед. Python 3 ва муҳити забони курс лозиманд.',
    output:
      'Барои дидани ҳар натиҷа result.html-ро кушоед ё result.json-ро дар ҳамин саҳифа интихоб кунед.',
    load: 'Кушодани натиҷаи санҷиши маҳаллӣ',
    sample: 'Додаҳои санҷишӣ',
    input: 'Вуруд',
    expected: 'Натиҷаи интизорӣ',
    actual: 'Натиҷаи шумо',
    passed: 'Гузашт',
    failed: 'Аз нав санҷед',
    invalid: 'Файли result.json-ро, ки барои ҳамин лоиҳа сохта шудааст, интихоб кунед.',
    error: 'Боргирӣ нашуд. Аз нав кӯшиш кунед.',
    runtime: 'Фармонҳое, ки санҷиш иҷро мекунад',
  },
};
type Row = { actual: string; error: string; ok: boolean };
const normalize = (value: string) => value.replace(/\r\n/g, '\n').replace(/\n$/, '');
export function NativeFinal({ projectId, project }: { projectId: string; project: NativeProject }) {
  const locale = useLearningStore((s) => s.language);
  const labels = words[locale];
  const key = 'course-final/' + projectId + '/source';
  const code = useLearningStore((s) => s.drafts[key] ?? project.starter);
  const save = useLearningStore((s) => s.saveDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [importError, setImportError] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const [{ default: JSZip }, res] = await Promise.all([
        import('jszip'),
        fetch('/course-checks/final-project.py.txt'),
      ]);
      if (!res.ok) throw new Error('checker');
      const zip = new JSZip();
      zip.file(project.filename, code);
      for (const [name, contents] of Object.entries(project.files ?? {})) zip.file(name, contents);
      zip.file('check.py', await res.text());
      zip.file(
        'project.json',
        JSON.stringify(
          {
            id: projectId,
            title: project.title[locale],
            filename: project.filename,
            files: [project.filename, ...Object.keys(project.files ?? {})],
            commands: project.commands,
            cases: project.cases,
            labels,
          },
          null,
          2,
        ),
      );
      zip.file(
        'TASK.txt',
        [
          project.title[locale],
          project.brief[locale],
          ...project.stages.map((s, i) => i + 1 + '. ' + s[locale]),
          labels.next,
          'python check.py',
          labels.output,
        ].join('\n\n'),
      );
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = projectId + '-final.zip';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  async function open(file?: File) {
    if (!file) return;
    setImportError(false);
    setRows([]);
    try {
      if (file.size > 300000) throw new Error('size');
      const data = JSON.parse(await file.text());
      if (
        data.id !== projectId ||
        !Array.isArray(data.runs) ||
        data.runs.length !== project.cases.length ||
        !data.runs.every(
          (row: Row) =>
            row &&
            typeof row.actual === 'string' &&
            typeof row.ok === 'boolean' &&
            typeof row.error === 'string',
        )
      )
        throw new Error('format');
      setRows(data.runs);
    } catch {
      setImportError(true);
    }
  }
  return (
    <div className="min-w-0 space-y-5">
      <ol className="list-decimal space-y-2 pl-6">
        {project.stages.map((s, i) => (
          <li key={i} id={'milestone-' + (i + 1)} className="scroll-mt-20 target:font-semibold">
            {s[locale]}
          </li>
        ))}
      </ol>
      <label className="block font-semibold">
        {labels.work} · {project.filename}
        <textarea
          className="mt-2 block w-full rounded-lg border bg-background p-3 font-mono text-sm font-normal"
          rows={10}
          value={code}
          maxLength={32000}
          dir="ltr"
          spellCheck={false}
          onChange={(e) => {
            save(key, e.target.value);
            setRows([]);
          }}
        />
      </label>
      <details>
        <summary>
          {labels.sample} ({project.cases.length})
        </summary>
        {project.cases.map((c, i) => (
          <section className="mt-3 grid gap-2 sm:grid-cols-2" key={i}>
            <div>
              {i + 1}. {labels.input}
              <pre className="overflow-auto bg-muted p-2">{c.input}</pre>
            </div>
            <div>
              {labels.expected}
              <pre className="overflow-auto bg-muted p-2">{c.output}</pre>
            </div>
          </section>
        ))}
      </details>
      <div className="space-y-2">
        <button className="button primary" disabled={busy} onClick={download}>
          {labels.pack}
        </button>
        {error && <p role="alert">{labels.error}</p>}
        <p>{labels.next}</p>
        <code>python check.py</code>
        <details>
          <summary>{labels.runtime}</summary>
          <pre className="overflow-auto">
            {project.commands
              .map((command) =>
                command
                  .join(' ')
                  .replaceAll('{source}', project.filename)
                  .replaceAll('{python}', 'python'),
              )
              .join('\n')}
          </pre>
        </details>
        <p>{labels.output}</p>
      </div>
      <label className="block text-sm font-semibold">
        {labels.load}
        <input
          type="file"
          accept=".json,application/json"
          className="mt-2 block max-w-full"
          onChange={(e) => void open(e.target.files?.[0])}
        />
      </label>
      {importError && <p role="alert">{labels.invalid}</p>}
      {rows.length > 0 && (
        <div role="status">
          {rows.map((row, i) => (
            <details className="my-2 border-t pt-2" open key={i}>
              <summary>
                {i + 1}.{' '}
                {row.ok && row.actual === normalize(project.cases[i].output)
                  ? labels.passed
                  : labels.failed}
              </summary>
              <p>{labels.expected}</p>
              <pre className="overflow-auto">{project.cases[i].output}</pre>
              <p>{labels.actual}</p>
              <pre className="overflow-auto">
                {row.actual}
                {row.error && '\n' + row.error}
              </pre>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
