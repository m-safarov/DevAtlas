'use client';

import { useState } from 'react';
import { CheckCircle2, Eye, FileCode2, Play } from 'lucide-react';
import { COURSE_CATALOG } from '@/content/courses/catalog';
import { CodeEditor } from '@/components/learning/code-editor';
import { useLearningStore } from '@/stores/learning-store';
import { COPY } from '@/lib/i18n';
import { EMMET_FROM_DAY } from '@/lib/editor-copy';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { courseText, type CourseLesson } from '@/lib/courses/schema';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { gradeHtmlDocument, HTML_CHECK_IDS, safeHtmlPreview, type HtmlCheck } from '@/lib/grading/html-grader';
import { runJavaScriptLocally } from '@/lib/sandbox/browser-runner';
import {
  buildCssPreviewHtml,
  checkPythonLocally,
  runSqlLocally,
  runTypeScriptLocally,
} from '@/lib/sandbox/local-runners';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { PracticeSubmissionResult } from '@/lib/practice/types';
import dynamic from 'next/dynamic';
import { HintGate } from './hint-gate';
import { PracticeExplanation } from './practice-explanation';
import { LocalPracticeDownload } from './local-practice-download';
import { PRACTICE_COPY, RUBRIC, practiceFileName, type HtmlCheckId } from './course-practice-copy';

// Heavy practice tools load only when a lesson needs them.
const FunctionPractice = dynamic(() =>
  import('./function-practice').then((module) => module.FunctionPractice),
);
const WrittenRubricReview = dynamic(() =>
  import('./written-rubric-review').then((module) => module.WrittenRubricReview),
);
const SqlitePractice = dynamic(() =>
  import('./sqlite-practice').then((module) => module.SqlitePractice),
);
const LessonAssessment = dynamic(() =>
  import('./lesson-assessment').then((module) => module.LessonAssessment),
);

/** The practice part of a course day: task, editor or answer field, checks and solution. */
export function CoursePractice({
  courseId,
  lesson,
}: {
  courseId: ImportedCourseId;
  lesson: CourseLesson;
}) {
  const state = useLearningStore();
  const copy = COPY[state.language];
  const ui = LEARNING_UI_COPY[state.language];
  // Rendered only for lessons that have practice.
  const practice = lesson.practice!;
  const [checks, setChecks] = useState<number[]>([]);
  const [results, setResults] = useState<HtmlCheck[] | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sandboxOut, setSandboxOut] = useState<{ stdout: string; stderr: string } | null>(null);
  const pythonCopy = {
    ru: ['Проверить синтаксис', 'Быстрая проверка не нашла ошибок. Код не запускался.'],
    tg: ['Санҷиши синтаксис', 'Санҷиши кӯтоҳ хато наёфт. Код иҷро нашуд.'],
    en: ['Check syntax', 'The basic check found no issues. Code was not run.'],
    es: ['Comprobar sintaxis', 'La comprobación básica no encontró errores. El código no se ejecutó.'],
  }[state.language];
  const [runningLocal, setRunningLocal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkRevision, setCheckRevision] = useState(0);
  const [serverStatus, setServerStatus] = useState<'verified' | 'unavailable' | null>(null);
  const code = state.courses[courseId]?.drafts[lesson.id] ?? practice.execution?.starter ?? '';
  const completed = state.courses[courseId]?.completedPractice.includes(lesson.id);
  // Only HTML day 1 has an automatic structure check; other code tasks are self-checked.
  const automatic = courseId === 'html' && lesson.id === 'html-day-01';
  const written = practice.kind === 'written';
  const language =
    COURSE_CATALOG.find((course) => course.id === courseId)?.editorLanguage ?? 'typescript';
  const pythonPrecheck = language === 'python';
  // Basic and advanced HTML/CSS courses render their practice in the preview iframe.
  const isCssCourse = courseId === 'css' || courseId === 'css-advanced';
  const isMarkupCourse = isCssCourse || courseId === 'html' || courseId === 'html-advanced';
  const isAdvancedMarkup = courseId === 'html-advanced' || courseId === 'css-advanced';
  const canRunBrowserCode =
    !written &&
    !practice.execution &&
    !(courseId === 'sql' && lesson.id === 'sql-day-01') &&
    (language === 'javascript' ||
      language === 'typescript' ||
      language === 'sql' ||
      language === 'python');
  const filename = practiceFileName(courseId, language);
  const rubric = RUBRIC[state.language];
  const labels = PRACTICE_COPY[state.language];
  const lineLabel = { ru: 'Строка', tg: 'Сатр', en: 'Line', es: 'Línea' }[state.language];
  const passed = results?.every((check) => check.passed);
  const firstFailure = results?.find((check) => !check.passed)?.id;
  const explainableCheck = HTML_CHECK_IDS.find((id) => id === firstFailure);
  const showExplanation = process.env.NEXT_PUBLIC_PRACTICE_AI_ENABLED === 'true' && explainableCheck;

  async function runInBrowserSandbox() {
    if (!code.trim()) return;
    setRunningLocal(true);
    setSandboxOut(null);
    try {
      const out =
        language === 'sql'
          ? await runSqlLocally(code)
          : language === 'typescript'
            ? await runTypeScriptLocally(code)
            : language === 'python'
              ? checkPythonLocally(code)
              : await runJavaScriptLocally(code);
      setSandboxOut(pythonPrecheck ? { stdout: '', stderr: out.stderr } : out);
    } finally {
      setRunningLocal(false);
    }
  }

  function update(value: string) {
    state.saveCourseDraft(courseId, lesson.id, value);
    setResults(null);
    setServerStatus(null);
  }
  /** Run semantic checks in the browser and ask the server to confirm valid submissions. */
  async function verify() {
    if (submitting) return;
    setCheckRevision((revision) => revision + 1);
    // An old response must not mark a new draft or account as complete.
    const storageName = useLearningStore.persist.getOptions().name;
    const current = () =>
      useLearningStore.persist.getOptions().name === storageName &&
      (useLearningStore.getState().courses[courseId]?.drafts[lesson.id] ??
        practice.execution?.starter ??
        '') === code;
    const next = gradeHtmlDocument(code);
    setPreview(code);
    setServerStatus(null);
    if (!next.every((check) => check.passed)) {
      setResults(next);
      return;
    }

    function saveLocalResult() {
      if (!current()) return;
      setResults(next);
      useLearningStore.getState().completeCoursePractice(courseId, lesson.id, true);
    }

    const client = getSupabaseBrowserClient();
    if (!client) {
      saveLocalResult();
      return;
    }
    setResults(null);
    setSubmitting(true);
    try {
      const { data, error } = await getSessionWithTimeout(client);
      if (error) throw error;
      if (!data.session) {
        saveLocalResult();
        return;
      }
      const response = await fetch('/api/practice/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + data.session.access_token,
        },
        body: JSON.stringify({ courseId, lessonId: lesson.id, code }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error('Server assessment unavailable');
      const result: PracticeSubmissionResult = await response.json();
      if (!current()) return;
      if (result.verified !== true) throw new Error('Invalid server assessment');
      if (result.passed === false && Array.isArray(result.checks)) {
        const failures = result.checks.filter(
          (check) => check?.passed === false && HTML_CHECK_IDS.some((id) => id === check.id),
        );
        if (failures.length > 0) {
          setResults(failures);
          return;
        }
      }
      if (result.passed !== true) throw new Error('Invalid server assessment');
      saveLocalResult();
      setServerStatus('verified');
    } catch {
      if (current()) {
        saveLocalResult();
        setServerStatus('unavailable');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="course-practice-studio">
      <details className="practice-instructions" open>
        <summary>{labels.instructions}</summary>
        <p className="preserve-lines">{courseText(practice.task, state.contentLanguage)}</p>
        <HintGate taskId={courseId + ':' + lesson.id} label={copy.hint}>
          {(practice.hints ?? [practice.hint]).map((hint, index) => (
            <p key={index} className="preserve-lines">
              {practice.hints ? <strong>{index + 1}. </strong> : null}
              {courseText(hint, state.contentLanguage)}
            </p>
          ))}
        </HintGate>
      </details>
      {written ? (
        <div className="written-practice">
          <label htmlFor={lesson.id + '-answer'}>{copy.yourAnswer}</label>
          <textarea
            id={lesson.id + '-answer'}
            rows={10}
            value={code}
            onChange={(event) => update(event.target.value)}
            maxLength={100000}
          />
          <p className="small muted">{copy.saved}</p>
        </div>
      ) : (
        <div className="editor-panel">
          <div className="editor-header">
            <span>
              <FileCode2 size={16} />
              {filename}
            </span>
            <span>{language}</span>
          </div>
          <CodeEditor
            path={courseId + '/' + lesson.id + '/' + filename}
            language={language}
            label={ui.yourCode}
            value={code}
            onChange={update}
            pasteGuard
            emmet={
              isMarkupCourse
                ? isAdvancedMarkup || (lesson.day ?? 0) >= EMMET_FROM_DAY
                : undefined
            }
          />
          <div className="editor-footer">
            <span>{copy.saved}</span>
            <div className="button-row">
              {isMarkupCourse && (
                <button
                  className="button subtle"
                  disabled={!code.trim()}
                  onClick={() => setPreview(isCssCourse ? buildCssPreviewHtml(code) : code)}
                >
                  <Eye size={16} />
                  {ui.showHtml}
                </button>
              )}
              {canRunBrowserCode && (
                <button
                  type="button"
                  className="button subtle"
                  disabled={!code.trim() || runningLocal}
                  onClick={() => void runInBrowserSandbox()}
                >
                  <Play size={16} />
                  {runningLocal ? copy.loading : pythonPrecheck ? pythonCopy[0] : 'Run'}
                </button>
              )}
              {automatic && (
                <button
                  type="button"
                  className="button primary"
                  disabled={!code.trim() || submitting}
                  onClick={verify}
                >
                  <Play size={16} />
                  {submitting ? copy.loading : labels.verify}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {isMarkupCourse && preview !== null && (
        <iframe
          title={ui.htmlResult}
          className="html-preview"
          sandbox=""
          referrerPolicy="no-referrer"
          srcDoc={safeHtmlPreview(preview)}
        />
      )}
      {sandboxOut && (
        <div
          className="rounded-xl border border-border bg-[#0b1020] p-3 font-mono text-xs text-slate-100"
          role="region"
          aria-live="polite"
        >
          {pythonPrecheck && !sandboxOut.stderr && <p className="m-0">{pythonCopy[1]}</p>}
          {sandboxOut.stdout && (
            <pre className="m-0 whitespace-pre-wrap text-emerald-300">{sandboxOut.stdout}</pre>
          )}
          {sandboxOut.stderr && (
            <pre className="m-0 mt-1 whitespace-pre-wrap text-rose-300">{sandboxOut.stderr}</pre>
          )}
        </div>
      )}
      {(courseId === 'python' || courseId === 'php') && !written && (
        <LocalPracticeDownload key={lesson.id} courseId={courseId} day={lesson.day} locale={state.language}
          code={code} task={courseText(practice.task, state.contentLanguage)} />
      )}
      {practice.execution && <FunctionPractice code={code} execution={practice.execution} />}
      {courseId === 'sql' && lesson.id === 'sql-day-01' && <SqlitePractice code={code} />}
      {automatic ? (
        <section className="practice-validation" aria-busy={submitting}>
          {results && (
            <>
              <p role="status">
                <strong style={{ color: passed ? 'var(--success-text)' : 'var(--danger-text)' }}>
                  <span aria-hidden="true">{passed ? '✓ ' : '× '}</span>
                  {passed ? labels.passed : labels.failed}
                </strong>
              </p>
              {!passed && (
                <ul>
                  {results
                    .filter((check) => !check.passed)
                    .map((check) => (
                      <li key={check.id} className="failed">
                        <span aria-hidden="true">×</span>
                        <div>
                          <div>{rubric[check.id as HtmlCheckId]}</div>
                          {typeof check.line === 'number' && Number.isSafeInteger(check.line) && check.line > 0 && (
                            <small>{lineLabel} {check.line}</small>
                          )}
                        </div>
                      </li>
                    ))}
                </ul>
              )}
              {showExplanation && (
                <PracticeExplanation checkId={showExplanation} locale={state.language} revision={checkRevision} />
              )}
            </>
          )}
        </section>
      ) : practice.rubric ? (
        <WrittenRubricReview
          courseId={courseId}
          lessonId={lesson.id}
          answer={code}
          rubric={practice.rubric}
          criteria={practice.criteria}
        />
      ) : (
        <section className="practice-validation">
          <p>{copy.manualHint}</p>
          {practice.criteria.map((criterion, index) => (
            <label className="course-criterion" key={index}>
              <input
                type="checkbox"
                checked={!!completed || checks.includes(index)}
                disabled={completed}
                onChange={(event) =>
                  setChecks(
                    event.target.checked
                      ? [...checks, index]
                      : checks.filter((value) => value !== index),
                  )
                }
              />
              {courseText(criterion, state.contentLanguage)}
            </label>
          ))}
          <button
            className="button subtle"
            disabled={completed || !code.trim() || checks.length !== practice.criteria.length}
            onClick={() => state.completeCoursePractice(courseId, lesson.id)}
          >
            <CheckCircle2 size={16} />
            {completed ? copy.completed : copy.manual}
          </button>
        </section>
      )}
      <details className="solution">
        <summary>{copy.solution}</summary>
        {(written || practice.referenceAnswer) && (
          <p className="preserve-lines">
            {practice.referenceAnswer
              ? courseText(practice.referenceAnswer, state.contentLanguage)
              : practice.solution}
          </p>
        )}
        {!written && practice.solution && (
          <pre tabIndex={0}>
            <code>{practice.solution}</code>
          </pre>
        )}
      </details>
      {serverStatus && (
        <p role="status" className={serverStatus === 'verified' ? 'success-text' : 'warning-text'}>
          {serverStatus === 'verified' ? labels.serverVerified : labels.serverUnavailable}
        </p>
      )}
      {courseId === 'html' && lesson.id === 'html-day-01' && (
        <LessonAssessment
          courseId={courseId}
          lessonId={lesson.id}
          code={code}
          onPracticePassed={(submittedCode) => {
            // Reuse the existing completion/XP path, including its server verifier.
            // A response for an edited draft must never complete the newer draft.
            if (useLearningStore.getState().courses[courseId]?.drafts[lesson.id] === submittedCode)
              void verify();
          }}
        />
      )}
    </div>
  );
}
