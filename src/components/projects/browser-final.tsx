'use client';

import { useState } from 'react';
import type { BrowserFinal as Project } from '@/content/projects/browser-finals';
import { LabExercise } from '@/components/labs/lab-screen';
import { useLearningStore } from '@/stores/learning-store';
import { ApplicationPreview, CustomArguments } from './project-playground';
import { applicationLabels } from '@/lib/projects/application-export';

const ui = {
  en: {
    milestones: 'Project stages',
    save: 'Download my project',
    error: 'Could not prepare the files. Try again.',
  },
  ru: {
    milestones: 'Этапы проекта',
    save: 'Скачать мой проект',
    error: 'Не удалось подготовить файлы. Повторите попытку.',
  },
  tg: {
    milestones: 'Марҳилаҳои лоиҳа',
    save: 'Боргирии лоиҳаи ман',
    error: 'Файлҳо омода нашуданд. Аз нав кӯшиш кунед.',
  },
};
export function BrowserFinal({
  courseId,
  project,
  initialStage = 0,
}: {
  courseId: string;
  project: Project;
  initialStage?: number;
}) {
  const locale = useLearningStore((s) => s.language);
  const drafts = useLearningStore((s) => s.drafts);
  const [index, select] = useState(initialStage);
  const [error, setError] = useState(false);
  const slug = 'course-final-' + courseId;
  const step = project.steps[index];
  const key = (id: string) => 'market-lab/' + slug + '/' + id;
  const sources = project.steps.map((s) => drafts[key(s.id)] ?? s.starter);
  async function download() {
    setError(false);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      let runInstructions = '';
      if (project.kind === 'js') {
        const { BROWSER_PROJECT_CHECKER } = await import('@/lib/projects/browser-project-checker');
        zip.file('check.mjs', BROWSER_PROJECT_CHECKER);
        zip.file(
          'checks.json',
          JSON.stringify(
            project.steps.flatMap((s) =>
              s.tests.map((test) => ({
                step: s.id,
                module: !!project.app,
                args: test.args ?? [],
                expected: test.expected,
              })),
            ),
            null,
            2,
          ),
        );
        runInstructions = applicationLabels[locale].offline;
        if (project.app) {
          const { addApplication, appInstructions } =
            await import('@/lib/projects/application-export');
          addApplication(zip, project.app, locale, project.title[locale]);
          runInstructions += '\n\n' + appInstructions(project.app, locale);
        }
      }
      zip.file(
        'TASK.txt',
        [
          project.title[locale],
          project.brief[locale],
          ...project.steps.map((s) => s.title[locale] + '\n' + s.task[locale]),
          runInstructions,
        ].join('\n\n'),
      );
      for (const s of project.steps) {
        const ext = project.kind === 'sql' ? 'sql' : 'js';
        const source = drafts[key(s.id)] ?? s.starter;
        zip.file(
          s.id + '/solution.' + ext,
          source + (project.app ? '\nexport default solve;\n' : ''),
        );
        s.tests.forEach((test, i) => {
          const path = s.id + '/case-' + (i + 1);
          if (test.setup) zip.file(path + '.sql', test.setup);
          if (test.args) zip.file(path + '-input.json', JSON.stringify(test.args, null, 2));
          zip.file(path + '-expected.json', JSON.stringify(test.expected, null, 2));
        });
      }
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = courseId + '-final.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="space-y-4">
      <nav aria-label={ui[locale].milestones} className="flex flex-wrap items-start gap-2">
        {project.steps.map((s, i) => {
          const saved = drafts[key(s.id) + '/passed'];
          const passed = !!saved && saved === (drafts[key(s.id)] ?? s.starter);
          return (
            <button
              type="button"
              key={s.id}
              aria-pressed={index === i}
              className={'button ' + (index === i ? 'primary' : 'subtle')}
              onClick={() => select(i)}
            >
              {i + 1}. {s.title[locale]} {passed ? '✓' : ''}
            </button>
          );
        })}
      </nav>
      <LabExercise
        key={step.id}
        lab={{ kind: project.kind, slug }}
        locale={locale}
        lesson={{
          id: step.id,
          title: step.title[locale],
          task: step.task[locale],
          teaching: '',
          hint: step.hint[locale],
          starter: step.starter,
          tests: step.tests,
        }}
        onNext={index + 1 < project.steps.length ? () => select(index + 1) : undefined}
      />
      {project.kind === 'js' && (
        <CustomArguments
          key={step.id}
          code={sources[index]}
          example={step.tests[0]?.args ?? []}
          locale={locale}
        />
      )}
      {project.app && (
        <ApplicationPreview
          key={JSON.stringify(sources)}
          app={project.app}
          sources={sources}
          locale={locale}
        />
      )}
      <button className="button subtle" onClick={download}>
        {ui[locale].save}
      </button>
      {error && <p role="alert">{ui[locale].error}</p>}
    </div>
  );
}
