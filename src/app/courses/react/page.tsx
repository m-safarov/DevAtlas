import { publishedCourseText } from '@/lib/courses/course-revision';
import { publishedRevisions } from '@/lib/courses/published-revisions';
import { PageTransition } from '@/components/layout/page-transition';
import { ReactCourseEntry } from '@/components/learning/react-course-entry';
import { courseDescription, courseDisplayName } from '@/lib/catalog-copy';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';

export async function generateMetadata() {
  const locale = await getRequestLocale();
  const text = publishedCourseText('react', await publishedRevisions('react'));
  return publicPageMetadata(
    locale,
    text['title.' + locale] ?? courseDisplayName('react', locale),
    text['description.' + locale] ?? courseDescription('react', locale),
    '/courses/react',
  );
}
export default async function ReactEntryPage() {
  return (
    <PageTransition>
      <ReactCourseEntry courseText={publishedCourseText('react',await publishedRevisions('react'))} />
    </PageTransition>
  );
}
