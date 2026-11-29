'use client';

import { useEffect } from 'react';
import type { PracticeAccess } from '@/lib/billing/practice-access';
import type { ImportedCourseId } from '@/lib/courses/ids';
import type { CourseLesson } from '@/lib/courses/schema';
import { CoursePractice } from './course-practice';
import { FlowChallenge, FlowGuided, StepCard } from './lesson-flow';
import { useDayCopy } from './lesson-flow-copy';
import { PracticeLock } from './practice-lock';

/** The task of the day, shown when the learner selects practice. */
export function PracticeStep({
  courseId,
  lesson,
  practiced,
  access = 'open',
  scrollToPractice = false,
}: {
  courseId: ImportedCourseId;
  lesson: CourseLesson;
  practiced: boolean;
  /** The task and editor render when the practice payload is available. */
  access?: PracticeAccess;
  scrollToPractice?: boolean;
}) {
  const t = useDayCopy();
  const flow = lesson.learningFlow;

  useEffect(() => {
    if (!scrollToPractice) return;
    // The #day-practice target is present only after this module mounts.
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === '#day-practice')
        document.getElementById('day-practice')?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [lesson.id, scrollToPractice]);

  return (
    <StepCard step="practice" title={t('practice')} done={practiced}>
      {flow && access === 'open' && <FlowGuided flow={flow} />}
      {flow && access === 'open' && <FlowChallenge flow={flow} />}
      {lesson.practice || lesson.practiceAvailable ? (
        access === 'open' && lesson.practice ? (
          <CoursePractice courseId={courseId} lesson={lesson} />
        ) : (
          <PracticeLock access={access === 'open' ? 'loading' : access} />
        )
      ) : (
        <p className="text-sm text-muted-foreground">{t('noPractice')}</p>
      )}
    </StepCard>
  );
}
