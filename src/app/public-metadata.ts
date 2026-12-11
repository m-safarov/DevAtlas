import { INTERFACE_LOCALES, type ActiveInterfaceLocale } from '@/lib/locale';
import { pageTitle } from '@/lib/page-titles';
import { PUBLIC_COPY } from '@/lib/public-copy';
import { publicPageMetadata } from '@/lib/seo';

export function publicMetadata(locale: ActiveInterfaceLocale, path: '/' | '/courses') {
  const copy = PUBLIC_COPY[locale];
  const title = path === '/' ? copy.title : pageTitle('courses', locale);
  return {
    ...publicPageMetadata(locale, title, copy.description, path),
    ...(path === '/' ? { title: { absolute: title } } : {}),
    alternates: {
      canonical: path,
      languages: {
        ...Object.fromEntries(INTERFACE_LOCALES.map((l) => [l, path + '?lang=' + l])),
        'x-default': path,
      },
    },
  };
}
