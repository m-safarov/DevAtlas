import { Landing } from '@/app/landing';
import { publicMetadata } from '@/app/public-metadata';
import { DEFAULT_LOCALE } from '@/lib/locale';
export const dynamic = 'force-static';
export const metadata = publicMetadata(DEFAULT_LOCALE, '/');
export default function Page() {
  return <Landing locale={DEFAULT_LOCALE} />;
}
