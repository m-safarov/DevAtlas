import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CoursePractice } from '@/components/courses/course-practice';
import { emptyProgress } from '@/lib/account/progress';
import type { CourseLesson } from '@/lib/courses/schema';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { useLearningStore } from '@/stores/learning-store';

const auth = vi.hoisted(() => ({ getSession: vi.fn(), account: vi.fn() }));
vi.mock('@/components/account/account-provider', () => ({ useAccount: auth.account }));
vi.mock('@/components/courses/lesson-assessment', () => ({ LessonAssessment: () => null }));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => ({ auth }) }));
vi.mock('@/components/learning/code-editor', () => ({
  CodeEditor: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
    <textarea aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));

const text = (en: string) => ({ ru: en, tg: en, en });
const lessonFor = (courseId: ImportedCourseId): CourseLesson => ({
  id: `${courseId}-day-02`,
  day: 2,
  title: text('Lesson'),
  summary: text('Summary'),
  level: 'intermediate',
  sourceIds: ['mdn'],
  sections: [{ title: text('How'), body: text('Body') }],
  questions: [],
  practice: { task: text('Task'), hint: text('Hint'), solution: 'body {}', criteria: [text('Criterion')] },
});

beforeEach(() => {
  localStorage.clear();
  useLearningStore.setState({ ...emptyProgress(), ready: true, language: 'en', contentLanguage: 'en' });
  auth.account.mockReturnValue({ user: null, loading: false });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each<[ImportedCourseId, string, string]>([
  ['html-advanced', '<main><h1>Advanced page</h1></main>', '<h1>Advanced page</h1>'],
  ['css-advanced', '.card { color: rebeccapurple; }', 'DevAtlas Preview'],
])('%s practice can be previewed in the sandboxed frame', (courseId, draft, expected) => {
  const lesson = lessonFor(courseId);
  useLearningStore.getState().saveCourseDraft(courseId, lesson.id, draft);
  const { container } = render(<CoursePractice courseId={courseId} lesson={lesson} />);
  fireEvent.click(screen.getByRole('button', { name: 'Preview HTML + CSS' }));
  const frame = container.querySelector('iframe.html-preview') as HTMLIFrameElement;
  expect(frame).not.toBeNull();
  expect(frame.getAttribute('sandbox')).toBe('');
  expect(frame.getAttribute('srcdoc')).toContain(expected);
});
