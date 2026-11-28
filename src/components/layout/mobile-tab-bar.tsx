'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { BarChart3, BookOpen, CalendarCheck, UserRound } from 'lucide-react';
import { COPY } from '@/lib/i18n';
import type { InterfaceLocale } from '@/lib/locale';
import { cn } from '@/lib/utils';
import { useLearningStore } from '@/stores/learning-store';
import { studyHome, workspaceCourse, workspaceReactMonth } from '@/lib/workspace-navigation';

const LABELS: Record<
  InterfaceLocale,
  { courses: string; progress: string; profile: string; nav: string }
> = {
  ru: { courses: 'Курсы', progress: 'Прогресс', profile: 'Профиль', nav: 'Основные разделы' },
  tg: { courses: 'Курсҳо', progress: 'Пешрафт', profile: 'Профил', nav: 'Бахшҳои асосӣ' },
  en: { courses: 'Courses', progress: 'Progress', profile: 'Profile', nav: 'Main sections' },
  es: { courses: 'Cursos', progress: 'Progreso', profile: 'Perfil', nav: 'Secciones principales' },
};

export function MobileTabBar() {
  const pathname = usePathname();
  const query = useSearchParams();
  const language = useLearningStore((state) => state.language);
  const selected = useLearningStore((state) => state.selectedCourse);
  const activeMonth = useLearningStore((state) => state.activeMonth);
  const copy = COPY[language];
  const labels = LABELS[language];
  const course = workspaceCourse(pathname, selected, query);
  const reactMonth = workspaceReactMonth(pathname, query, activeMonth);
  const homeHref = studyHome(course, course !== selected ? reactMonth : undefined);
  const learningActive =
    pathname === '/home' ||
    pathname === homeHref ||
    pathname === '/practice' ||
    pathname === '/answers' ||
    pathname.startsWith('/answers/') ||
    pathname.startsWith('/lesson/') ||
    pathname === `/courses/${course}/tests` ||
    pathname === `/courses/${course}/answers`;

  const tabs = [
    { href: homeHref, label: copy.home, icon: CalendarCheck, active: learningActive },
    {
      href: '/courses',
      label: labels.courses,
      icon: BookOpen,
      active:
        !learningActive &&
        (pathname === '/courses' ||
          pathname.startsWith('/courses/') ||
          pathname === '/plan' ||
          pathname.startsWith('/plan/')),
    },
    {
      href: '/progress',
      label: labels.progress,
      icon: BarChart3,
      active: pathname === '/progress',
    },
    {
      href: '/profile',
      label: labels.profile,
      icon: UserRound,
      active:
        pathname === '/profile' || pathname.startsWith('/profile/') || pathname === '/settings',
    },
  ];

  return (
    <nav
      aria-label={labels.nav}
      className="mobile-tab-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/88 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.22)] backdrop-blur-xl min-[861px]:hidden"
    >
      {tabs.map(({ href, label, icon: Icon, active }) => (
        <Link
          key={href}
          prefetch={false}
          href={href}
          transitionTypes={['nav-fade']}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium no-underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
            active ? 'font-semibold text-brand' : 'text-muted-foreground',
          )}
        >
          <span
            className={cn(
              'flex h-8 w-14 items-center justify-center rounded-2xl transition-all duration-200 ease-out',
              active &&
                '-translate-y-0.5 bg-primary text-primary-foreground shadow-[0_8px_18px_-8px_rgba(79,70,229,0.72)]',
            )}
          >
            <Icon size={21} strokeWidth={1.85} aria-hidden="true" />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
