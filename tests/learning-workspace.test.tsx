import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { BookmarksList } from '@/components/learning/bookmarks-list';
import { progressCopy } from '@/components/progress/progress-copy';
import { WeeklyActivityChart } from '@/components/progress/weekly-activity-chart';
import { buildProgressReport } from '@/lib/progress/weekly-report';
import { switchLearningAccount, useLearningStore } from '@/stores/learning-store';

it('filters saved courses and lessons and recovers when the last filtered item is removed', () => {
  localStorage.clear();
  switchLearningAccount(null);
  useLearningStore.setState({
    language: 'en',
    bookmarks: {
      'course:html': { courseId: 'html', title: 'HTML + CSS', at: 2 },
      'react:2:5': { courseId: 'react', month: 2, day: 5, title: 'Effects', at: 1 },
    },
  });
  render(<BookmarksList />);
  const select = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  select('Courses (1)');
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
  expect(screen.queryByText('Effects')).toBeNull();
  select('Lessons (1)');
  expect(screen.getByRole('link', { name: /Effects/ }).getAttribute('href')).toBe(
    '/home?month=2&day=5',
  );
  select('Remove bookmark: Effects');
  expect(screen.getByRole('button', { name: 'All (1)' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('link', { name: /HTML/ }).getAttribute('href')).toBe(
    '/courses/html/plan',
  );
});

it('plots actual study duration, preserving zero weeks and the readable weekly figures', () => {
  const today = '2026-12-15';
  const report = buildProgressReport({
    today,
    registeredOn: '2026-12-01',
    sources: [
      {
        id: 'html',
        total: 30,
        confirmedDays: [],
        completedTopics: [],
        completedPractice: [],
        answers: {},
        draftClock: {},
        studySeconds: { '2026-12-01': 60, '2026-12-15': 120 },
      },
    ],
  });
  const copy = progressCopy('en');
  const chart = (weeks: typeof report.weeks) => (
    <WeeklyActivityChart weeks={weeks} today={today} locale="en" copy={copy} />
  );
  const { container, rerender } = render(chart(report.weeks));
  const bars = Array.from(container.querySelectorAll('figure rect'), (rect) =>
    Number(rect.getAttribute('height')),
  );
  expect(bars).toHaveLength(3);
  expect(bars[1]).toBe(0);
  expect(bars[2]).toBeGreaterThan(0);
  expect(bars[2]).toBe(bars[0] * 2);
  expect(screen.getByText(new RegExp(copy.duration(0, 2)))).toBeTruthy();
  rerender(chart(report.weeks.map((week) => ({ ...week, seconds: 0 }))));
  expect(container.querySelector('figure')).toBeNull();
});
