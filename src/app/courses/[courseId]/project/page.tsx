import { notFound } from 'next/navigation';
import { isCourseId } from '@/lib/courses/ids';
import { courseAccessTier } from '@/lib/courses/access';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';
import { projectFor } from '@/lib/projects/final-registry';
import { FinalScreen } from '@/components/projects/final-screen';
import { NativeFinal } from '@/components/projects/native-final';
import { BrowserFinal } from '@/components/projects/browser-final';
import { PortfolioFinal } from '@/components/projects/portfolio-final';
import { ReactFinal } from '@/components/projects/react-final';
import { WebDesignFinal } from '@/components/projects/web-design-final';

type Props = {
  params: Promise<{ courseId: string }>;
  searchParams?: Promise<{ stage?: string | string[] }>;
};
function findProject(id: string) {
  if (!isCourseId(id) || courseAccessTier(id) !== 'starter') return null;
  return projectFor(id);
}
export async function generateMetadata({ params }: Props) {
  const { courseId } = await params;
  const project = findProject(courseId);
  if (!project) return {};
  const locale = await getRequestLocale();
  return publicPageMetadata(
    locale,
    project.title[locale],
    project.brief[locale],
    '/courses/' + courseId + '/project',
  );
}
export default async function ProjectPage({ params, searchParams }: Props) {
  const { courseId } = await params;
  const project = findProject(courseId);
  if (!project) notFound();
  if (project.kind === 'react') return <ReactFinal />;
  const selected = (await searchParams)?.stage;
  const initialStage = selected === '2' ? 1 : selected === '3' ? 2 : 0;
  return (
    <FinalScreen courseId={courseId} title={project.title} brief={project.brief}>
      {project.kind === 'web' ? (
        <WebDesignFinal
          key={initialStage}
          initialStage={initialStage}
          courseId={project.course}
          project={project.project}
        />
      ) : project.kind === 'native' ? (
        <NativeFinal courseId={courseId} project={project.project} />
      ) : project.kind === 'browser' ? (
        <BrowserFinal
          key={initialStage}
          initialStage={initialStage}
          courseId={courseId}
          project={project.project}
        />
      ) : (
        <PortfolioFinal courseId={courseId} brief={project.project} />
      )}
    </FinalScreen>
  );
}
