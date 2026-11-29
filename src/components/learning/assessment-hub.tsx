'use client';
import Link from 'next/link';
import { StudySession } from './study-session';
import { SessionHub } from './session-hub';
import { sessionConfig } from '@/lib/session-config';
import { useLearningStore } from '@/stores/learning-store';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import type { ReactSessionContent, ReactSessionCounts } from '@/lib/react-session-content';
export function AssessmentHub({
  params,
  content,
  counts,
}: {
  params: Record<string, string | string[] | undefined>;
  content?: ReactSessionContent;
  counts: { test: ReactSessionCounts; interview: ReactSessionCounts };
}) {
  const ui = LEARNING_UI_COPY[useLearningStore((state) => state.language)];
  const test = sessionConfig('test', params),
    interview = sessionConfig('interview', params);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{ui.testsInterview}</h1>
          <p>{ui.assessmentIntro}</p>
        </div>
        <Link href="/answers" className="button subtle">
          {ui.answersInterview}
        </Link>
      </div>
      <section className="assessment-block" aria-label={ui.tests}>
        <h2>1. {ui.tests}</h2>
        {content ? (
          <StudySession key={'test' + JSON.stringify(test)} config={test} content={content} />
        ) : (
          <SessionHub mode="test" counts={counts.test} embedded />
        )}
      </section>
      <section
        id="interview"
        className="assessment-block interview-block"
        aria-label={ui.interview}
      >
        <h2>2. {ui.interview}</h2>
        {content ? (
          <StudySession key={'interview' + JSON.stringify(interview)} config={interview} content={content} />
        ) : (
          <SessionHub mode="interview" counts={counts.interview} embedded />
        )}
      </section>
    </>
  );
}
