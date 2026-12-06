import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_PAGE_COOKIE, checkAdminPage } from '@/lib/account/admin-page-session';

export async function proxy(request: NextRequest) {
  const check = await checkAdminPage(request.cookies.get(ADMIN_PAGE_COOKIE)?.value);
  const response = check.ok
    ? NextResponse.next()
    : NextResponse.rewrite(new URL('/__devatlas_missing__', request.url), { status: 404 });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: '/admin/:path*' };
