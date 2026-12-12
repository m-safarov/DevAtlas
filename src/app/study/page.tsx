import { PageTransition } from '@/components/layout/page-transition';
import { titleMetadata } from '@/lib/page-titles';
import { StudySession } from '@/components/learning/study-session';
import { SessionHub } from '@/components/learning/session-hub';
import { sessionConfig } from '@/lib/session-config';
import { publishedSessionContent, REACT_SESSION_COUNTS } from '@/lib/react-session-content';
export function generateMetadata() {
  return titleMetadata('study');
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const config = sessionConfig('learn', await searchParams);
  if (!config.daily && !config.topic && !config.group && !config.review)
    return (
      <PageTransition>
        <SessionHub mode="learn" counts={REACT_SESSION_COUNTS.test} />
      </PageTransition>
    );
  return (
    <PageTransition>
      <StudySession key={JSON.stringify(config)} config={config} content={await publishedSessionContent(config)} />
    </PageTransition>
  );
}
