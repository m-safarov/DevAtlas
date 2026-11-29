'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { courseDisplayName } from '@/lib/catalog-copy';
import { ACCOUNT_COPY } from '@/lib/account-copy';
import { COPY } from '@/lib/i18n';
import { useCourseProgress } from '@/lib/use-course-progress';
import { studyHome } from '@/lib/workspace-navigation';
import { useLearningStore } from '@/stores/learning-store';
import { AccountAvatar } from './account-avatar';
import { useAccount } from './account-provider';
import { PROFILE_COPY } from './profile-copy';

export function ProfileOverview() {
  const account = useAccount();
  const { course, language, percent, label, reactMonth } = useCourseProgress();
  const chosen = useLearningStore((state) => state.courseChosen);
  const notes = useLearningStore((state) =>
    course === 'react' ? state.notes : state.courses[course]?.notes,
  );
  const hasCourse = chosen || percent > 0 || Boolean(notes?.length);
  const accountCopy = ACCOUNT_COPY[language];
  const copy = PROFILE_COPY[language];
  const courseLink = course === 'react' ? `/plan/${reactMonth}` : `/courses/${course}/plan`;

  return (
    <>
      <header className="panel grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-6 sm:p-7">
        <AccountAvatar className="size-16! text-2xl! sm:size-20!" />
        <div className="min-w-0 grow">
          <h1 className="text-xl font-semibold text-foreground wrap-break-word sm:text-2xl">
            {account.profile?.displayName || accountCopy.profile}
          </h1>
          {account.user?.email ? (
            <p className="text-sm text-muted-foreground wrap-break-word">{account.user.email}</p>
          ) : !account.user ? (
            <p className="text-sm text-muted-foreground">{accountCopy.guestDescription}</p>
          ) : null}
        </div>
        {account.profile ? (
          <Link
            className="button primary col-span-2 justify-self-start sm:col-span-1"
            href="/profile/edit"
          >
            <Pencil size={17} aria-hidden="true" /> {copy.editAction}
          </Link>
        ) : !account.user ? (
          <Link
            className="button primary col-span-2 justify-self-start sm:col-span-1"
            href="/login?next=%2Fprofile"
          >
            {accountCopy.guestLogin}
          </Link>
        ) : null}
      </header>

      <div className={hasCourse ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
        <section aria-labelledby="profile-course" className="panel grid content-start gap-4 p-5">
          <h2 id="profile-course" className="text-lg font-semibold">
            {copy.course}
          </h2>
          {hasCourse ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong>{courseDisplayName(course, language)}</strong>
                <span className="text-sm tabular-nums text-muted-foreground">{label}</span>
              </div>
              <Progress value={percent} label={copy.course + ', ' + label} />
              <div className="flex flex-wrap gap-2">
                <Link className="button primary" href={studyHome(course)}>
                  {copy.resume}
                </Link>
                <Link className="button subtle" href={courseLink}>
                  {copy.openCourse}
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{copy.noCourse}</p>
              <Link className="button subtle w-fit" href="/courses">
                {copy.chooseCourse}
              </Link>
            </>
          )}
        </section>

        {hasCourse && (
          <section aria-labelledby="profile-notes" className="panel grid content-start gap-3 p-5">
            <h2 id="profile-notes" className="text-lg font-semibold">
              {copy.notes}
            </h2>
            {notes?.length ? (
              <ul className="divide-y divide-border">
                {notes.slice(0, 3).map((note) => (
                  <li key={note.id} className="grid gap-1 py-2">
                    <strong className="wrap-break-word">{note.title}</strong>
                    <p className="line-clamp-3 text-sm whitespace-pre-line text-muted-foreground wrap-break-word">
                      {note.content}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{copy.noNotes}</p>
            )}
          </section>
        )}
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={accountCopy.profile}>
        <Link className="button subtle" href="/progress">
          {copy.progress}
        </Link>
        <Link className="button subtle" href="/settings#account-profile">
          {COPY[language].settings}
        </Link>
      </nav>
    </>
  );
}
