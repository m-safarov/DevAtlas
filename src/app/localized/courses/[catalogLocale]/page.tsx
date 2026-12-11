import CoursesPage from '@/app/courses/catalog-page';
import { publicMetadata } from '@/app/public-metadata';
import { INTERFACE_LOCALES, type ActiveInterfaceLocale } from '@/lib/locale';
export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return INTERFACE_LOCALES.map((locale) => ({ catalogLocale: locale }));
}
type Props = { params: Promise<{ catalogLocale: ActiveInterfaceLocale }> };
export async function generateMetadata({ params }: Props) {
  return publicMetadata((await params).catalogLocale, '/courses');
}
export default function Page() {
  return <CoursesPage />;
}
