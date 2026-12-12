import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyProgress } from '@/lib/account/progress';
import type { CourseLesson } from '@/lib/courses/schema';
import { courseDayReady } from '@/lib/courses/plan';
import { useLearningStore } from '@/stores/learning-store';

const account = vi.hoisted(() => ({
  value: { configured: true, loading: false, user: null as null | { id: string } },
}));
const billing = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => account.value }));
vi.mock('@/lib/billing/billing-client', () => ({ billingFetch: billing.fetch }));
vi.mock('@/components/courses/lesson-assessment', () => ({ LessonAssessment: () => null }));
vi.mock('@/components/learning/code-editor', () => ({
  CodeEditor: ({ label }: { label: string }) => <textarea aria-label={label} data-editor />,
}));

import { PracticeStep } from '@/components/courses/lesson-practice-step';
import { usePlanAccess, usePracticeAccess } from '@/components/courses/use-practice-access';

const text = (ru: string) => ({ ru, tg: ru, en: ru });
const lesson: CourseLesson = {
  id: 'html-day-02',
  day: 2,
  title: text('Урок'),
  summary: text('Описание'),
  level: 'beginner',
  sourceIds: ['html-standard'],
  sections: [{ title: text('Разбор'), body: text('Объяснение') }],
  questions: [],
  practice: {
    task: text('Секретное задание'),
    hint: text('Подсказка'),
    solution: '<h1>Ответ</h1>',
    criteria: [text('Критерий')],
  },
};

beforeEach(() => {
  useLearningStore.setState({
    ...emptyProgress(),
    ready: true,
    language: 'ru',
    contentLanguage: 'ru',
  });
  account.value = { configured: true, loading: false, user: null };
  billing.fetch.mockReset();
});
afterEach(() => cleanup());

describe('practice lock card', () => {
  it('shows an unavailable message when practice has failed to load', () => {
    const { container } = render(
      <PracticeStep courseId="html" lesson={lesson} practiced={false} access="locked" />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось загрузить практику');
    expect(screen.queryByRole('link', { name: 'Посмотреть тарифы' })).toBeNull();
    expect(screen.queryByText('Секретное задание')).toBeNull();
    expect(container.querySelector('[data-editor], textarea, details.solution')).toBeNull();
    expect(screen.queryByRole('button', { name: /Проверить|Отметить/ })).toBeNull();
  });

  it('shows a busy status while practice loads', () => {
    render(<PracticeStep courseId="html" lesson={lesson} practiced={false} access="loading" />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Загружаем практику…')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Секретное задание')).toBeNull();
  });

  it('renders the task and editor when practice is loaded', () => {
    const { container } = render(
      <PracticeStep courseId="html" lesson={lesson} practiced={false} access="open" />,
    );
    expect(screen.getByText('Секретное задание')).toBeInTheDocument();
    expect(container.querySelector('[data-editor]')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('practice access rules', () => {
  it('opens practice immediately without billing for guests and signed-in learners', () => {
    expect(renderHook(() => usePracticeAccess()).result.current).toBe('open');
    account.value = { configured: true, loading: true, user: null };
    expect(renderHook(() => usePracticeAccess()).result.current).toBe('open');
    account.value = { configured: true, loading: false, user: { id: 'start-user' } };
    expect(renderHook(() => usePracticeAccess()).result.current).toBe('open');
    expect(billing.fetch).not.toHaveBeenCalled();
  });

  it('a locked practice does not block finishing the day', () => {
    const item = { day: 2, section: 'answers', lesson } as Parameters<typeof courseDayReady>[0];
    expect(courseDayReady(item, ['html-day-02'], [])).toBe(false);
    expect(courseDayReady(item, ['html-day-02'], [], false)).toBe(true);
    expect(courseDayReady(item, [], [], false)).toBe(false);
  });

  it('still reads the billing plan for paid features', async () => {
    expect(renderHook(() => usePlanAccess('aiTutor')).result.current).toBe('locked');
    account.value = { configured: false, loading: false, user: null };
    expect(renderHook(() => usePlanAccess('aiTutor')).result.current).toBe('open');
    account.value = { configured: true, loading: true, user: null };
    expect(renderHook(() => usePlanAccess('aiTutor')).result.current).toBe('loading');

    let answer: (value: unknown) => void = () => undefined;
    billing.fetch.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    account.value = { configured: true, loading: false, user: { id: 'pro-user' } };
    const pro = renderHook(() => usePlanAccess('aiTutor'));
    expect(pro.result.current).toBe('loading');
    expect(billing.fetch).toHaveBeenCalledWith('/api/billing/status', expect.objectContaining({
      expectedUserId: 'pro-user',
    }));
    await act(async () => answer({
      signedIn: true, userId: 'pro-user',
      membership: { tier: 'pro', active: true, expiresAt: '2099-01-01T00:00:00Z' },
    }));
    expect(pro.result.current).toBe('open');

    billing.fetch.mockResolvedValue({ signedIn: true, userId: 'start-user', membership: null });
    account.value = { configured: true, loading: false, user: { id: 'start-user' } };
    const start = renderHook(() => usePlanAccess('aiTutor'));
    await waitFor(() => expect(start.result.current).toBe('locked'));
  });
});
