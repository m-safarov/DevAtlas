import CoursesPage from '@/app/courses/catalog-page';
import { publicMetadata } from '@/app/public-metadata';
import { DEFAULT_LOCALE } from '@/lib/locale';
export const dynamic = 'force-static';
export const metadata = publicMetadata(DEFAULT_LOCALE, '/courses');
export default function Page() {
  return <CoursesPage />;
}
