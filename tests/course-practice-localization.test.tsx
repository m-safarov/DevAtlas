import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CoursePractice } from '@/components/courses/course-practice';
import { emptyProgress } from '@/lib/account/progress';
import type { CourseLesson } from '@/lib/courses/schema';
import { useLearningStore } from '@/stores/learning-store';

const auth = vi.hoisted(() => ({ getSession: vi.fn(), account: vi.fn() }));
vi.mock('@/components/account/account-provider', () => ({ useAccount: auth.account }));
// This suite covers the existing practice diagnostics; the independently
// mounted assessment has its own account-aware component and browser tests.
vi.mock('@/components/courses/lesson-assessment',()=>({LessonAssessment:()=>null}));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => ({ auth }) }));
vi.mock('@/components/learning/code-editor', () => ({
  CodeEditor: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => <textarea aria-label={label} value={value} onChange={event => onChange(event.target.value)} />,
}));

const labels = [
  { locale:'ru', instructions:'Условие задания', verify:'Проверить решение', rubric:'У html указан язык lang', failed:'Неверно. Исправьте:', passed:'Верно. Практика сохранена.', verified:'Решение подтверждено сервером. XP начислен в защищённом журнале.', unavailable:'Серверная проверка недоступна. Учебный результат сохранён только локально; попробуйте позже.' },
  { locale:'tg', instructions:'Шарти супориш', verify:'Санҷидани ҳалли масъала', rubric:'Забони lang дар html навишта шудааст', failed:'Нодуруст. Ислоҳ кунед:', passed:'Дуруст. Практика сабт шуд.', verified:'Ҳалли масъала аз тарафи сервер тасдиқ шуд. XP дар сабти муҳофизатшуда нигоҳ дошта шуд.', unavailable:'Санҷиши серверӣ дастрас нест. Натиҷаи омӯзишӣ танҳо маҳаллӣ сабт шуд; баъдтар санҷед.' },
  { locale:'en', instructions:'Task instructions', verify:'Check solution', rubric:'Set the html lang attribute', failed:'Incorrect. Fix:', passed:'Correct. Practice saved.', verified:'Server verified. XP recorded in the protected ledger.', unavailable:'Server assessment unavailable. Your learning result is local only; retry later.' },
] as const;
const text = (ru: string) => ({ ru, tg:'Тоҷикӣ', en:'English' });
const lesson: CourseLesson = {
  id:'html-day-01', day:1, title:text('Первый урок'), summary:text('Описание'), level:'beginner', sourceIds:['html-standard'], sections:[{ title:text('Разбор'), body:text('Объяснение') }], questions:[],
  practice:{ task:text('Авторское задание'), hint:text('Подсказка'), solution:'<h1>Пример</h1>', criteria:[text('Критерий')] },
};
const validCode = '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Мой проект</title></head><body><main><h1>Привет</h1><p>Мой текст</p><a href="https://developer.mozilla.org/">Документация</a></main></body></html>';

beforeEach(() => {
  localStorage.clear();
  useLearningStore.setState({ ...emptyProgress(), ready:true, contentLanguage:'ru' });
  auth.getSession.mockResolvedValue({ data:{ session:{ access_token:'test-session-token', user:{ id:'learner-a' } } }, error:null });
  auth.account.mockReturnValue({ user:{ id:'learner-a' }, loading:false });
  vi.stubEnv('NEXT_PUBLIC_PRACTICE_AI_ENABLED', '');
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('shows a localized reference together with a code solution', () => {
  useLearningStore.setState({ language: 'en', contentLanguage: 'en' });
  const example: CourseLesson = {
    ...lesson,
    id: 'nextjs-day-04',
    practice: {
      ...lesson.practice!,
      referenceAnswer: { ru: 'Проверьте статус ответа.', tg: 'Статуси ҷавобро санҷед.', en: 'Check the response status.' },
      solution: 'console.log("Response checked");',
    },
  };
  const { container } = render(<CoursePractice courseId="nextjs" lesson={example} />);
  const reference = container.querySelector('details.solution') as HTMLDetailsElement;
  reference.open = true;
  expect(screen.getByText('Check the response status.')).toBeVisible();
  expect(reference.querySelector('code')).toHaveTextContent('console.log("Response checked");');
});

it.each(labels)('$locale uses interface language for rubric and controls without translating authored content', async copy => {
  useLearningStore.setState({ language:copy.locale });
  useLearningStore.getState().saveCourseDraft('html',lesson.id,'<h1>Incomplete</h1>');
  render(<CoursePractice courseId="html" lesson={lesson} />);
  expect(screen.getByText(copy.instructions)).toBeVisible();
  expect(screen.getByText('Авторское задание')).toBeVisible();
  fireEvent.click(screen.getByRole('button',{ name:copy.verify }));
  expect(await screen.findByRole('status')).toHaveTextContent(copy.failed);
  // Short result: only the requirements that failed are listed.
  expect(screen.getByText(copy.rubric)).toBeVisible();
  expect(auth.getSession).not.toHaveBeenCalled();
  expect(useLearningStore.getState().contentLanguage).toBe('ru');
});

it.each(labels)('$locale localizes successful server assessment status', async copy => {
  useLearningStore.setState({ language:copy.locale });
  useLearningStore.getState().saveCourseDraft('html',lesson.id,validCode);
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ ok:true,json:async () => ({ verified:true,passed:true }) }));
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button',{ name:copy.verify }));
  expect(await screen.findByText(copy.verified)).toBeVisible();
  expect(screen.getByText(copy.passed)).toBeVisible();
  expect(screen.getByText(copy.passed).style.color).toBe('var(--success-text)');
});

it.each(labels)('$locale localizes unavailable server status without losing the local result', async copy => {
  useLearningStore.setState({ language:copy.locale });
  useLearningStore.getState().saveCourseDraft('html',lesson.id,validCode);
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new TypeError('offline')));
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button',{ name:copy.verify }));
  expect(await screen.findByText(copy.unavailable)).toBeVisible();
  expect(screen.getByText(copy.passed)).toBeVisible();
});

it('updates existing diagnostics on interface-language change and preserves the draft', async () => {
  useLearningStore.setState({ language:'en' });
  useLearningStore.getState().saveCourseDraft('html',lesson.id,'<h1>My draft</h1>');
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button',{ name:'Check solution' }));
  expect(await screen.findByRole('status')).toHaveTextContent(labels[2].failed);
  act(() => useLearningStore.getState().setPreferences({ language:'tg' }));
  expect(screen.getByRole('button',{ name:labels[1].verify })).toBeVisible();
  expect(screen.getByText(labels[1].rubric)).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(labels[1].failed);
  expect(useLearningStore.getState().courses.html?.drafts[lesson.id]).toBe('<h1>My draft</h1>');
  expect(useLearningStore.getState().contentLanguage).toBe('ru');
});

it('shows an exact red diagnostic for a malformed tag and no fabricated line for missing markup', async () => {
  useLearningStore.setState({ language: 'en' });
  useLearningStore.getState().saveCourseDraft('html', lesson.id, '<!doctype html>\n<html>\n<body><main><h1>Page</h1></main>');
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Check solution' }));
  expect(screen.getByText(labels[2].failed).style.color).toBe('var(--danger-text)');
  const language = screen.getByText(labels[2].rubric).closest('li');
  expect(language).toHaveClass('failed');
  expect(language).toHaveTextContent('Line 2');
  const missingTitle = screen.getByText('Give the page a nonempty title').closest('li');
  expect(missingTitle).not.toHaveTextContent('Line');
});

it('uses the authenticated rejection and does not mark a locally valid draft complete', async () => {
  useLearningStore.setState({ language: 'en' });
  useLearningStore.getState().saveCourseDraft('html', lesson.id, validCode);
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      verified: true,
      passed: false,
      checks: [{ id: 'link', passed: false, line: 3 }],
    }),
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Check solution' }));
  expect(await screen.findByRole('status')).toHaveTextContent(labels[2].failed);
  expect(screen.getByText('Add a meaningful HTTPS documentation link').closest('li')).toHaveTextContent('Line 3');
  expect(fetchMock).toHaveBeenCalledWith('/api/practice/submit', expect.objectContaining({ method: 'POST' }));
  expect(screen.queryByText(labels[2].passed)).not.toBeInTheDocument();
  expect(useLearningStore.getState().courses.html?.completedPractice).not.toContain(lesson.id);
});

it('requests only a public failure code and locale when an authenticated learner asks for a hint', async () => {
  vi.stubEnv('NEXT_PUBLIC_PRACTICE_AI_ENABLED', 'true');
  useLearningStore.setState({ language: 'en' });
  useLearningStore.getState().saveCourseDraft('html', lesson.id, validCode.replace(' lang="ru"', ''));
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ focus: 'example' }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Check solution' }));
  expect(screen.getByText('Incorrect. Fix:')).toBeVisible();
  expect(fetchMock).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Explain the first issue with AI' }));
  expect(await screen.findByText('<html lang="en">')).toBeVisible();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith('/api/practice/explain', expect.objectContaining({
    body: JSON.stringify({ checkId: 'language', locale: 'en' }),
  }));
  expect(screen.getByText('Incorrect. Fix:')).toBeVisible();
  expect(useLearningStore.getState().courses.html?.completedPractice).not.toContain(lesson.id);
});

it('keeps the deterministic fix visible when the explanation is offline', async () => {
  vi.stubEnv('NEXT_PUBLIC_PRACTICE_AI_ENABLED', 'true');
  useLearningStore.setState({ language: 'en' });
  useLearningStore.getState().saveCourseDraft('html', lesson.id, '<p>Draft</p>');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Check solution' }));
  fireEvent.click(screen.getByRole('button', { name: 'Explain the first issue with AI' }));
  expect(await screen.findByText('AI guidance is unavailable. Use the fix above.')).toBeVisible();
  expect(screen.getByText('Incorrect. Fix:')).toBeVisible();
  expect(screen.getByText('Declare an HTML document: <!doctype html>')).toBeVisible();
});

it('does not expose the AI explanation action to guests', () => {
  vi.stubEnv('NEXT_PUBLIC_PRACTICE_AI_ENABLED', 'true');
  auth.account.mockReturnValue({ user: null, loading: false });
  useLearningStore.setState({ language: 'en' });
  useLearningStore.getState().saveCourseDraft('html', lesson.id, '<p>Draft</p>');
  render(<CoursePractice courseId="html" lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Check solution' }));
  expect(screen.getByText('Incorrect. Fix:')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Explain the first issue with AI' })).not.toBeInTheDocument();
});
