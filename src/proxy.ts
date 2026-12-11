import { isInterfaceLocale, LOCALE_COOKIE, negotiateLocale } from '@/lib/locale';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_PAGE_COOKIE, checkAdminPage } from '@/lib/account/admin-page-session';

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/' || pathname === '/courses') {
    const explicit = searchParams.get('lang');
    const locale = isInterfaceLocale(explicit)
      ? explicit
      : negotiateLocale({
          savedLocale: request.cookies.get(LOCALE_COOKIE)?.value,
          country: request.headers.get('x-vercel-ip-country'),
          cloudflareCountry: request.headers.get('cf-ipcountry'),
          acceptLanguage: request.headers.get('accept-language'),
        });
    const target = request.nextUrl.clone();
    target.pathname = (pathname === '/' ? '/localized/' : '/localized/courses/') + locale;
    const response = locale === 'en' ? NextResponse.next() : NextResponse.rewrite(target);
    // Never let a downstream shared cache reuse one visitor's negotiated language.
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  const check = await checkAdminPage(request.cookies.get(ADMIN_PAGE_COOKIE)?.value);
  const response = check.ok
    ? NextResponse.next()
    : NextResponse.rewrite(new URL('/__devatlas_missing__', request.url), { status: 404 });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/', '/courses', '/admin/:path*'] };
