import { Landing } from '@/app/landing';
import { publicMetadata } from '@/app/public-metadata';
import { INTERFACE_LOCALES, type ActiveInterfaceLocale } from '@/lib/locale';
export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return INTERFACE_LOCALES.map((locale) => ({ landingLocale: locale }));
}
type Props = { params: Promise<{ landingLocale: ActiveInterfaceLocale }> };
export async function generateMetadata({ params }: Props) {
  return publicMetadata((await params).landingLocale, '/');
}
export default async function Page({ params }: Props) {
  const locale = (await params).landingLocale;
  return <Landing locale={locale} />;
}
