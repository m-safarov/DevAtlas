import CoursesPage from '@/app/courses/catalog-page';
import { publicMetadata } from '@/app/public-metadata';
export const dynamic = 'force-static';
export const metadata = publicMetadata('en', '/courses');
export default function Page() {
  return <CoursesPage />;
}
