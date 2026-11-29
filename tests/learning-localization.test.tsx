import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CourseWorkspace } from '@/components/courses/course-workspace';
import { AssessmentHub } from '@/components/learning/assessment-hub';
import { reactSessionContent, REACT_SESSION_COUNTS } from '@/lib/react-session-content';
import { TutorDrawer } from '@/components/layout/tutor-drawer';
import { QuestionAnswer } from '@/components/learning/question-answer';
import { ALL_QUESTIONS } from '@/content/course';
import { emptyProgress } from '@/lib/account/progress';
import type { CourseContent } from '@/lib/courses/schema';
import { courseWorkspaceDelivery } from '@/lib/courses/delivery';
import { useLearningStore } from '@/stores/learning-store';
import { useAppStore } from '@/stores/app-store';

vi.mock('@/components/account/account-provider', () => ({ useAccount: () => ({ user: null }) }));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => null }));
vi.mock('@/components/learning/code-editor', () => ({ CodeEditor: ({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}) => <textarea aria-label={label} value={value} onChange={event=>onChange(event.target.value)}/> }));
vi.mock('@/components/learning/study-session', () => ({ StudySession: () => <div data-testid="study-session" /> }));
vi.mock('@/components/learning/session-hub', () => ({ SessionHub: () => <div data-testid="session-hub" /> }));

const locales = [
  { locale: 'ru', heading: 'Тесты и интервью', tests: 'Тесты', interview: 'Интервью', answers: 'Ответы и интервью',
    code: 'Ваш код', preview: 'Показать HTML + CSS', result: 'Результат вашего HTML + CSS',
    send: 'Отправить', close: 'Закрыть Tutor', question: 'Вопрос к Tutor', login: 'Вход / регистрация',
    loadError: 'Не удалось загрузить курс.', retry: 'Повторить', aiError: 'Для вопроса к AI войдите через Google или email.' },
  { locale: 'en', heading: 'Tests & interview', tests: 'Tests', interview: 'Interview', answers: 'Answers & interview',
    code: 'Your code', preview: 'Preview HTML + CSS', result: 'Your HTML + CSS result',
    send: 'Send', close: 'Close Tutor', question: 'Question for Tutor', login: 'Sign in / register',
    loadError: 'Could not load the course.', retry: 'Retry', aiError: 'Sign in with Google or email to ask AI a question.' },
  { locale: 'tg', heading: 'Санҷишҳо ва мусоҳиба', tests: 'Санҷишҳо', interview: 'Мусоҳиба', answers: 'Ҷавобҳо ва мусоҳиба',
    code: 'Коди шумо', preview: 'Нишон додани HTML + CSS', result: 'Натиҷаи HTML + CSS-и шумо',
    send: 'Фиристодан', close: 'Пӯшидани Tutor', question: 'Савол ба Tutor', login: 'Воридшавӣ / регистрация',
    loadError: 'Курс бор карда нашуд.', retry: 'Аз нав кӯшиш кунед', aiError: 'Барои саволи AI бо Google ё email ба аккаунт ворид шавед.' },
] as const;
const text = (ru: string) => ({ ru, tg: 'Тоҷикӣ: ' + ru, en: 'English: ' + ru });
const content: CourseContent = {
  courseId: 'html', sources: [{ id: 'source-1', title: 'Source', url: 'https://example.com/course' }], files: [],
  lessons: [{ id: 'lesson-1', day: 1, title: text('Русский урок'), summary: text('Описание урока'), level: 'beginner', sourceIds: ['source-1'],
    sections: [{ title: text('Объяснение'), body: text('Авторский текст') }],
    questions: [{ id: 'question-1', question: text('Вопрос курса'), answer: text('Ответ курса'), options: [text('Да'), text('Нет')], correctIndex: 0 }],
    practice: { task: text('Русское задание'), hint: text('Подсказка курса'), solution: '<h1>Hello</h1>', criteria: [text('Заголовок виден')] } }],
};

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
  useLearningStore.setState({ ...emptyProgress(), ready: true, contentLanguage: 'ru', selectedCourse: 'html', courseChosen: true });
  useAppStore.setState({ tutorDrawerOpen: false, tutorQuestion: null });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe.each(locales)('$locale learning interface', labels => {
  beforeEach(() => useLearningStore.setState({ language: labels.locale }));

  it('renders localized assessment headings and preserves both session modes', () => {
    const result = render(<AssessmentHub params={{}} counts={REACT_SESSION_COUNTS} />);
    expect(screen.getByRole('heading', { name: labels.heading, level: 1 })).toBeVisible();
    expect(screen.getByRole('region', { name: labels.tests })).toContainElement(screen.getByRole('heading', { name: '1. ' + labels.tests }));
    expect(screen.getByRole('region', { name: labels.interview })).toContainElement(screen.getByRole('heading', { name: '2. ' + labels.interview }));
    expect(screen.getByRole('link', { name: labels.answers })).toHaveAttribute('href', '/answers');
    expect(screen.getAllByTestId('session-hub')).toHaveLength(2);
    result.rerender(<AssessmentHub params={{ topic: 'topic-1' }} counts={REACT_SESSION_COUNTS}
      content={reactSessionContent({ mode: 'interview', topic: 'topic-1' })} />);
    expect(screen.getAllByTestId('study-session')).toHaveLength(2);
  });

  it('localizes practice controls while preserving authored material and saved code', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    render(<CourseWorkspace courseId="html" section="practice" initialWorkspace={courseWorkspaceDelivery(content, 'home', 1)} day={1} />);
    expect(screen.getByRole('heading', { name: 'Русский урок' })).toBeVisible();
    await screen.findByLabelText(labels.code);
    expect(screen.getByText('Русское задание')).toBeVisible();
    fireEvent.change(screen.getByLabelText(labels.code), { target: { value: '<h1>Saved work</h1>' } });
    fireEvent.click(screen.getByRole('button', { name: labels.preview }));
    const preview = screen.getByTitle(labels.result).getAttribute('srcdoc');
    expect(preview).toContain('<h1>Saved work</h1>');
    expect(preview).toContain("connect-src 'none'");
    expect(screen.getByTitle(labels.result)).toHaveAttribute('sandbox', '');
    expect(useLearningStore.getState().courses.html?.drafts['lesson-1']).toBe('<h1>Saved work</h1>');
    expect(useLearningStore.getState().contentLanguage).toBe('ru');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('localizes course loading failures and successfully retries', async () => {
    const { index, selected } = courseWorkspaceDelivery(content, 'home', 1);
    const fetcher = vi.fn()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(Response.json(index))
      .mockResolvedValueOnce(Response.json(selected));
    vi.stubGlobal('fetch', fetcher);
    render(<CourseWorkspace courseId="html" section="practice" day={1} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(labels.loadError);
    fireEvent.click(screen.getByRole('button', { name: labels.retry }));
    await screen.findByLabelText(labels.code);
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      '/api/courses/html?view=index',
      '/api/courses/html?view=index',
      '/api/courses/html?day=1&practice=1',
    ]);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('localizes Tutor controls and errors while requesting the independent content language', async () => {
    useLearningStore.setState({ contentLanguage: 'en', selectedCourse: 'react' });
    useAppStore.setState({ tutorDrawerOpen: true });
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: 'Барои саволи AI бо Google ё email ба аккаунт ворид шавед.' }) });
    vi.stubGlobal('fetch', fetcher);
    render(<TutorDrawer />);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: labels.login })).toHaveAttribute('href', '/login');
    expect(within(dialog).getByLabelText(labels.question)).toHaveFocus();
    fireEvent.click(within(dialog).getByRole('button', { name: 'useState?' }));
    expect(within(dialog).getByLabelText(labels.question)).toHaveValue('What is useState for?');
    fireEvent.click(within(dialog).getByRole('button', { name: labels.send }));
    await screen.findByText(labels.aiError);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ language: 'en', userText: 'What is useState for?' });
    expect(within(dialog).getByLabelText(labels.question)).toBeEnabled();
    fireEvent.click(within(dialog).getByRole('button', { name: labels.close }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('uses the interface language for a lesson Tutor button and keeps its Tajik question context', () => {
    useLearningStore.setState({ contentLanguage: 'tg' });
    const question = ALL_QUESTIONS[0];
    const deepLabels = { ru: 'Объясни подробнее', en: 'Explain more', tg: 'Чуқур фаҳмон' };
    render(<QuestionAnswer question={question} />);
    expect(screen.getByText(question.answer)).toBeVisible();
    const button = screen.getByRole('button', { name: deepLabels[labels.locale] });
    expect(button).toHaveAttribute('lang', labels.locale);
    fireEvent.click(button);
    expect(useAppStore.getState()).toMatchObject({ tutorDrawerOpen: true, tutorQuestion: { id: question.id, text: question.question } });
  });
});

it('reacts to interface locale changes without discarding the practice draft or changing content', async () => {
  render(<CourseWorkspace courseId="html" section="practice" initialWorkspace={courseWorkspaceDelivery(content, 'home', 1)} day={1} />);
  await screen.findByLabelText('Ваш код');
  fireEvent.change(screen.getByLabelText('Ваш код'), { target: { value: '<h1>Keep me</h1>' } });
  act(() => useLearningStore.getState().setPreferences({ language: 'tg' }));
  expect(screen.getByRole('button', { name: 'Нишон додани HTML + CSS' })).toBeVisible();
  expect(screen.getByLabelText('Коди шумо')).toHaveValue('<h1>Keep me</h1>');
  expect(screen.getByRole('heading', { name: 'Русский урок' })).toBeVisible();
  expect(useLearningStore.getState().contentLanguage).toBe('ru');
});

it('clearly identifies Russian fallback for an untranslated English lesson in a Tajik interface', () => {
  useLearningStore.setState({ language: 'tg', contentLanguage: 'en' });
  const untranslated = structuredClone(content);
  delete untranslated.lessons[0].title.en;
  render(<CourseWorkspace courseId="html" section="home" initialWorkspace={courseWorkspaceDelivery(untranslated, 'home', 1)} day={1} />);
  expect(screen.getByRole('heading', { name: 'Русский урок' })).toBeVisible();
  expect(screen.getByRole('note')).toHaveTextContent('Баъзе мавод ба забони интихобшудаи омӯзиш тарҷума нашудааст ва ба русӣ нишон дода мешавад.');
  expect(useLearningStore.getState().contentLanguage).toBe('en');
});

it('opens the localized first day instead of a separate day-zero preparation', () => {
  useLearningStore.setState({ language:'en',contentLanguage:'tg',selectedCourse:'css' });
  render(<CourseWorkspace courseId="css" section="home" initialWorkspace={courseWorkspaceDelivery({ ...content, courseId: 'css' }, 'home', 1)} day={1} />);
  expect(screen.getByRole('heading',{name:'Тоҷикӣ: Русский урок'})).toBeVisible();
  expect(screen.queryByRole('heading',{name:'Введение в CSS'})).not.toBeInTheDocument();
  expect(screen.getByRole('link',{name:'Day 1'})).toHaveAttribute('href','/courses/css/home?day=1');
});

it('updates Tutor chrome and prior errors when locale changes, preserving successful replies and history', async () => {
  useLearningStore.setState({ contentLanguage: 'tg', selectedCourse: 'react' });
  useAppStore.setState({ tutorDrawerOpen: true });
  const fetcher = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ mode: 'local', reply: 'Ҷавоби аслии тоҷикӣ', usage: { totalTokens: 0 } }) })
    .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({ error: 'Лимит ё токенҳои провайдери AI тамом шуданд. Ҳисоби провайдерро санҷед.' }) });
  vi.stubGlobal('fetch', fetcher);
  render(<TutorDrawer />);
  fireEvent.change(screen.getByLabelText('Вопрос к Tutor'), { target: { value: 'useState?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));
  await screen.findByText('Ҷавоби аслии тоҷикӣ');
  fireEvent.click(screen.getByRole('button', { name: 'Объясни подробнее' }));
  await screen.findByText('Лимит или токены AI-провайдера закончились. Проверьте аккаунт провайдера.');
  expect(screen.queryByText(/Локально|токенов|AI может ошибаться/)).not.toBeInTheDocument();
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({ language: 'tg', isDeep: true, userText: 'useState?', history: [
    { role: 'user', content: 'useState?' }, { role: 'assistant', content: 'Ҷавоби аслии тоҷикӣ' },
  ] });
  act(() => useLearningStore.getState().setPreferences({ language: 'en' }));
  expect(screen.getByText('The AI provider limit or tokens have run out. Check the provider account.')).toBeVisible();
  expect(screen.getByText('Ҷавоби аслии тоҷикӣ')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Send' })).toBeVisible();
  expect(screen.getByText(/Hello! I am AI Tutor/)).toBeVisible();
  // The cleaned chat has no token counters, source labels, caution line or subtitle.
  expect(screen.queryByText(/d+ tokens|Local|AI can make mistakes|AI может ошибаться|AI · AnyModel/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Project materials first|Сначала материалы проекта/)).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByLabelText('Question for Tutor')).toBeEnabled());
});

it('renders QuestionAnswer external sources only for valid https:// URLs with rel="noopener noreferrer"', () => {
  const base = ALL_QUESTIONS[0];
  const { rerender } = render(
    <QuestionAnswer question={{ ...base, source: 'https://react.dev/learn' }} />,
  );
  const link = screen.getByRole('link', { name: 'react.dev' });
  expect(link).toHaveAttribute('href', 'https://react.dev/learn');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');

  for (const unsafe of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'http://react.dev/learn',
    'https:not-a-valid-host',
    'https://[invalid',
  ]) {
    rerender(<QuestionAnswer question={{ ...base, source: unsafe }} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  }
});
