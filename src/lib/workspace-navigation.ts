import { isCourseId, type CourseId } from '@/lib/courses/ids';

export const WORKSPACE_AUTH_RETURN = 'devatlas-auth-return';

export function workspaceCourse(
  pathname: string,
  selected: CourseId,
  query?: Pick<URLSearchParams, 'get' | 'size'>,
): CourseId {
  const [, area, id] = pathname.split('/');
  if (area === 'courses' && id && isCourseId(id)) return id;
  if (
    area === 'lesson' ||
    area === 'practice' ||
    (area === 'plan' && id) ||
    (area === 'home' && query?.get('month')) ||
    (area === 'answers' && (id || query?.size))
  ) return 'react';
  return selected;
}

export function studyHome(course: CourseId, reactMonth?: number) {
  if (course !== 'react') return `/courses/${course}/home`;
  return reactMonth ? `/home?month=${reactMonth}` : '/home';
}

export function workspaceReactMonth(pathname: string, query: Pick<URLSearchParams, 'get'>, saved: number) {
  const month = pathname.startsWith('/plan/') ? pathname.split('/')[2] : query.get('month');
  return month === '2' || (!month && saved === 2) ? 2 : 1;
}

export function workspaceReturnPath(value: string | null, origin: string) {
  if (!value?.startsWith('/') || value.startsWith('//')) return null;
  try {
    const url = new URL(value, origin);
    if (
      url.origin !== origin ||
      url.pathname.startsWith('//') ||
      /^\/(login|auth|api)(\/|$)/.test(url.pathname)
    ) {
      return null;
    }
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export function workspaceParent(pathname: string, course: CourseId, chosen: boolean, reactMonth?: number) {
  if (pathname === '/courses') return '/';
  if (pathname === '/projects/helpdesk' || pathname.startsWith('/labs/')) return '/courses';
  if (pathname.startsWith('/profile/') || pathname === '/settings') return '/profile';
  if (pathname.startsWith('/workshops/')) return '/workshops';
  if (pathname.startsWith('/answers/')) return reactMonth ? '/answers?source=all' : '/answers';
  if (pathname === '/courses/react/practice-library' || pathname === '/courses/react/project') return '/courses/react';
  const [area, id, section] = pathname.split('/').slice(1);
  if (area === 'courses') {
    if (id && isCourseId(id) && id !== 'react' && section && section !== 'plan') {
      return `/courses/${id}/${section === 'tests' ? 'home' : 'plan'}`;
    }
    return '/courses';
  }
  if (pathname === '/home') return '/courses';
  if (
    pathname === '/admin' ||
    pathname === '/plans' ||
    pathname === '/certificates' ||
    pathname === '/portfolio'
  ) {
    return '/profile';
  }
  return chosen ? studyHome(course, reactMonth) : '/courses';
}
