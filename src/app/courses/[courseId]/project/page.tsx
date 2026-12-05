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
import {
  TYPESCRIPT_ADVANCED_PROJECT,
  TYPESCRIPT_ADVANCED_PROJECT_ID,
} from '@/content/projects/typescript-advanced';

type Props = {
  params: Promise<{ courseId: string }>;
  searchParams?: Promise<{ stage?: string | string[] }>;
};
function findProject(id: string, stage?: string | string[]) {
  if (!isCourseId(id) || courseAccessTier(id) !== 'starter') return null;
  if (id === 'typescript' && stage === 'advanced') {
    return {
      kind: 'native' as const,
      title: TYPESCRIPT_ADVANCED_PROJECT.title,
      brief: TYPESCRIPT_ADVANCED_PROJECT.brief,
      project: TYPESCRIPT_ADVANCED_PROJECT,
      projectId: TYPESCRIPT_ADVANCED_PROJECT_ID,
    };
  }
  return projectFor(id);
}
export async function generateMetadata({ params, searchParams }: Props) {
  const { courseId } = await params;
  const project = findProject(courseId, (await searchParams)?.stage);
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
  const selected = (await searchParams)?.stage;
  const project = findProject(courseId, selected);
  if (!project) notFound();
  if (project.kind === 'react') return <ReactFinal />;
  const initialStage = selected === '2' ? 1 : selected === '3' ? 2 : 0;
  const projectId = 'projectId' in project ? project.projectId : courseId;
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
        <NativeFinal
          key={projectId}
          projectId={projectId}
          project={project.project}
        />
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
