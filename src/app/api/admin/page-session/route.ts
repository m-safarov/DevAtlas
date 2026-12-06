import { NextResponse } from 'next/server';
import { ADMIN_PAGE_COOKIE, ADMIN_PAGE_SESSION_SECONDS } from '@/lib/account/admin-page-session';
import { requireAdmin } from '@/lib/account/require-admin';

function setPageSession(request: Request, token: string, maxAge: number) {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(ADMIN_PAGE_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: new URL(request.url).protocol === 'https:',
    path: '/admin',
    maxAge,
  });
  return response;
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 403 });
  }
  const admin = await requireAdmin(request);
  if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status });
  const token = request.headers.get('authorization')!.slice('Bearer '.length);
  return setPageSession(request, token, ADMIN_PAGE_SESSION_SECONDS);
}

export function DELETE(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 403 });
  }
  return setPageSession(request, '', 0);
}
