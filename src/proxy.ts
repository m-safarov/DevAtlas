import {
  DEFAULT_LOCALE,
  isInterfaceLocale,
  LOCALE_COOKIE,
  localeFromLink,
  migrateSavedLocale,
  negotiateLocale,
} from '@/lib/locale';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_PAGE_COOKIE, checkAdminPage } from '@/lib/account/admin-page-session';

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const explicit = localeFromLink(searchParams);
  const acceptLanguage = request.headers.get('accept-language');
  const isPublicPage = pathname === '/' || pathname === '/courses';
  const isLegacyPath = /^\/es(?:\/|$)/.test(pathname);
  const oldLanding = pathname === '/localized/es';
  const oldCatalog = pathname === '/localized/courses/es';
  // A retired URL has one stable destination regardless of browser or account preferences.
  const requested = searchParams.getAll('lang');
  const adminPage = /^\/admin(?:\/|$)/i.test(pathname);
  const oldLanguage = !adminPage && requested.length === 1 && /^es(?:-|$)/i.test(requested[0]);
  if (isLegacyPath || oldLanding || oldCatalog || oldLanguage) {
    const target = request.nextUrl.clone();
    if (oldLanding) target.pathname = '/';
    if (oldCatalog) target.pathname = '/courses';
    if (isLegacyPath) target.pathname = pathname.replace(/^\/es(?:\/+|$)/, '/');
    target.searchParams.set('lang', DEFAULT_LOCALE);
    const response = NextResponse.redirect(target, 308);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  if (isPublicPage) {
    const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = explicit ?? negotiateLocale({
      savedLocale,
      country: request.headers.get('x-vercel-ip-country'),
      cloudflareCountry: request.headers.get('cf-ipcountry'),
      acceptLanguage,
    });
    const target = request.nextUrl.clone();
    target.pathname = (pathname === '/' ? '/localized/' : '/localized/courses/') + locale;
    const response = locale === DEFAULT_LOCALE ? NextResponse.next() : NextResponse.rewrite(target);
    // A link can choose this page's language. Migrate the cookie independently.
    const migrated = !isInterfaceLocale(savedLocale) && migrateSavedLocale(savedLocale, [acceptLanguage ?? '']);
    if (migrated) {
      response.cookies.set(LOCALE_COOKIE, migrated, {
        path: '/', sameSite: 'lax', maxAge: 31536000, secure: request.nextUrl.protocol === 'https:',
      });
    }
    // Never let a downstream shared cache reuse one visitor's negotiated language.
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  if (!adminPage) {
    if (!explicit) return NextResponse.next();
    // Forward the language of a deep link for this request only.
    request.cookies.set(LOCALE_COOKIE, explicit);
    return NextResponse.next({ request: { headers: request.headers } });
  }
  const check = await checkAdminPage(request.cookies.get(ADMIN_PAGE_COOKIE)?.value);
  const response = check.ok
    ? NextResponse.next()
    : NextResponse.rewrite(new URL('/__devatlas_missing__', request.url), { status: 404 });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = {
  matcher: [
    '/', '/courses', '/admin/:path*', '/es/:path*', '/localized/es', '/localized/courses/es',
    { source: '/((?!api/|_next/).*)', has: [{ type: 'query', key: 'lang' }] },
  ],
};
