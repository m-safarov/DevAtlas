import { cache } from 'react';
import { cookies } from 'next/headers';
import { requireAdmin } from './require-admin';

export const ADMIN_PAGE_COOKIE = 'devatlas-admin-page';
export const ADMIN_PAGE_SESSION_SECONDS = 15 * 60;

export function checkAdminPage(token: string | undefined) {
  return requireAdmin(new Request('https://devatlas.invalid/admin', {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  }));
}

export const getAdminPageSession = cache(async () => {
  return checkAdminPage((await cookies()).get(ADMIN_PAGE_COOKIE)?.value);
});
