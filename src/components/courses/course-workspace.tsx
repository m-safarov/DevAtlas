'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { FileText } from 'lucide-react';
import { LoadingState } from '@/components/learning/loading-state';
import { coursePublishedDays } from '@/content/courses/catalog';
import { emptyCourseProgress } from '@/lib/account/progress';
import { planName } from '@/lib/billing/plans';
import { COURSE_MATERIAL_LABEL } from '@/lib/course-copy';
import { courseAccessTier } from '@/lib/courses/access';
import { courseFallbackLanguage, type CourseWorkspaceDelivery } from '@/lib/courses/delivery';
import type { ImportedCourseId } from '@/lib/courses/ids';
import { coursePlanDayAnchor, courseSectionHref } from '@/lib/courses/links';
import { courseDayProgress } from '@/lib/courses/plan';
import { blockingCourseDay } from '@/lib/courses/strict-attempt';
import { COPY } from '@/lib/i18n';
import {
  LEARNING_UI_COPY,
  contentFallbackNotice,
} from '@/lib/learning-ui-copy';
import { PREMIUM_COPY } from '@/lib/premium-copy';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import { subscribeHash } from './course-hash';
import { CourseDay } from './course-day';
import { DAY_COPY } from './course-day-copy';
import { MATERIALS_TITLE } from './course-workspace-copy';
import { CourseWorkspaceHeader } from './course-workspace-header';
import { useAccount } from '@/components/account/account-provider';
import { usePracticeAccess } from './use-practice-access';
import { useMembershipStatus } from './use-membership-status';
import { OwnerEditLink } from './owner-edit-link';
import type { CourseDayDelivery, CourseIndex } from '@/lib/courses/schema';

const CourseReview = dynamic(() => import('./course-review').then((module) => module.CourseReview));
const CourseHeader = dynamic(() => import('./course-header').then((module) => module.CourseHeader));
const TrackPath = dynamic(() => import('./course-navigation').then((module) => module.TrackPath));
const JavaScriptMonths = dynamic(() =>
  import('./course-navigation').then((module) => module.JavaScriptMonths),
);
const CoursePlan = dynamic(() => import('./course-plan').then((module) => module.CoursePlan));

const EMPTY_PROGRESS = emptyCourseProgress();
const SELECTED_DAY_KEY = 'selected-day-v3';
const ACCESS_STATUSES = [401, 403, 503];

// Old URLs may identify the lesson or an individual theory section by fragment.
const readHash = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
};

/** Downloadable files attached to the course. One closed line until the learner opens it. */
function CourseMaterials({ files }: { files: CourseIndex['files'] }) {
  const language = useLearningStore((state) => state.language);
  if (!files.length) return null;
  return (
    <details className="course-materials mt-5 rounded-xl border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 py-2.5 text-[15px] font-medium">
        <FileText size={16} aria-hidden="true" />
        {MATERIALS_TITLE[language]} · {files.length}
      </summary>
      <ul className="grid gap-2 border-t border-border px-4 py-3">
        {files.map((file, index) => {
          const extension = file.title.match(/\.([a-z0-9]{1,8})$/i)?.[1];
          return (
            <li key={file.id}>
              <a className="text-link" href={file.url} download title={file.title}>
                <FileText size={16} aria-hidden="true" />
                {COURSE_MATERIAL_LABEL[language]} {index + 1}
                {extension && ` · ${extension.toUpperCase()}`}
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** Shown when the course could not be loaded, for example a paid course without access. */
function CourseAccessGate({
  courseId,
  accessStatus,
  onRetry,
}: {
  courseId: ImportedCourseId;
  accessStatus: number | null;
  onRetry: () => void;
}) {
  const language = useLearningStore((state) => state.language);
  const ui = LEARNING_UI_COPY[language];
  const premium = PREMIUM_COPY[language];
  const requiredTier = courseAccessTier(courseId);

  const message =
    requiredTier === 'starter'
      ? ui.courseUnavailable
      : accessStatus === 401
      ? premium.login
      : accessStatus === 403
        ? premium.required + ' ' + planName(requiredTier === 'expert' ? 'expert' : 'pro')
        : accessStatus === 503
          ? premium.unavailable
          : ui.courseUnavailable;

  return (
    <div className="panel course-access-gate">
      <p role="alert">{message}</p>
      {requiredTier !== 'starter' && <p>{premium.protected}</p>}
      <div className="button-row">
        {accessStatus === 401 && (
          <Link className="button primary" href="/login">
            {premium.signIn}
          </Link>
        )}
        {accessStatus && requiredTier !== 'starter' && (
          <Link className="button subtle" href="/plans">
            {premium.plans}
          </Link>
        )}
        <button className="button subtle" onClick={onRetry}>
          {ui.retry}
        </button>
      </div>
    </div>
  );
}

/**
 * One course page: plan, the day (lesson + practice + check on one page), tests, answers
 * or review (revision and weak topics together). All days are open.
 */
export function CourseWorkspace({
  courseId,
  courseText,
  section,
  initialWorkspace,
  day: requestedDay,
  practiceExtras,
  finalLink,
}: {
  courseId: ImportedCourseId;
  section: string;
  courseText?: Record<string, string>;
  initialWorkspace?: CourseWorkspaceDelivery;
  practiceExtras?: React.ReactNode;
  finalLink?: React.ReactNode;
  day?: number;
}) {
  const state = useLearningStore();
  const copy = COPY[state.language];
  const ui = LEARNING_UI_COPY[state.language];
  const progress = state.courses[courseId] || EMPTY_PROGRESS;
  const lessonFragment = useSyncExternalStore(subscribeHash, readHash, () => '');
  const requiredTier = courseAccessTier(courseId);
  const account = useAccount();
  const { isOwner } = useMembershipStatus();
  const practiceAccess = usePracticeAccess();
  const publicCourse = requiredTier === 'starter';
  const userId = publicCourse ? null : account.user?.id ?? null;
  const accountLoading = !publicCourse && account.loading;
  const accountKey = publicCourse ? 'public' : accountLoading ? 'loading' : userId ?? 'guest';
  const ownerKey = `${courseId}:${accountKey}`;
  const [previousOwner, setPreviousOwner] = useState(ownerKey);
  const [loadedIndex, setLoadedIndex] = useState<CourseIndex | null>(null);
  const [loadedDay, setLoadedDay] = useState<{ key: string; selected: CourseDayDelivery } | null>(null);
  const [failure, setFailure] = useState<{ key: string; status: number | null } | null>(null);
  const [retry, setRetry] = useState(0);
  if (previousOwner !== ownerKey) {
    setPreviousOwner(ownerKey);
    setLoadedIndex(null);
    setLoadedDay(null);
    setFailure(null);
  }

  const readyForContent = !accountLoading && previousOwner === ownerKey;
  const workspace = publicCourse ? initialWorkspace : undefined;
  const index = readyForContent ? workspace?.index ?? loadedIndex : null;
  const reviewPage = section === 'revision' || section === 'weak-topics';
  const includePractice = practiceAccess === 'open' && (section === 'home' || section === 'practice');

  // Opening a course page makes it the selected course and closes side panels.
  const { selectedCourse, courseChosen, chooseCourse } = state;
  useEffect(() => {
    if (selectedCourse === courseId && courseChosen) return;
    chooseCourse(courseId);
    useAppStore.setState({ sidebarOpen: false, tutorDrawerOpen: false, tutorQuestion: null });
  }, [courseId, selectedCourse, courseChosen, chooseCourse]);

  const plan = index?.plan ?? [];
  const statuses = courseDayProgress(
    plan,
    progress.completedTopics,
    // A submitted day remains complete even if practice was unavailable at submission.
    [
      ...progress.completedPractice,
      ...plan
        .filter((item) => progress.confirmedDays.includes(String(item.day)))
        .map((item) => item.lesson.id),
    ],
    progress.confirmedDays,
  );
  const doneDays = statuses.days.filter((item) => item.status === 'done').length;

  // Which day to show: the day in the URL, else the last day the learner opened,
  // else the current day. Older versions saved the selected day under other keys.
  const oldSelection = progress.drafts['selected-day-v2'];
  const rememberedDay = Number(
    progress.drafts[SELECTED_DAY_KEY] ??
      (courseId === 'html' && oldSelection !== undefined
        ? Number(oldSelection) + 1
        : progress.drafts['selected-day']),
  );
  const remembered = blockingCourseDay(plan, rememberedDay, progress.confirmedDays)
    ? undefined
    : statuses.days.find((entry) => entry.day === rememberedDay);
  const fragmentLessonId = lessonFragment.replace(/-section-\d+$/, '');
  const legacyDay = plan.find((entry) => entry.lesson.id === lessonFragment)?.day
    ?? plan.find((entry) => entry.lesson.id === fragmentLessonId)?.day;
  const day = requestedDay ?? legacyDay ?? remembered?.day ?? statuses.current?.day ?? plan.at(-1)?.day ?? 1;
  const saveCourseDraft = state.saveCourseDraft;
  const prerequisiteMissing = Boolean(blockingCourseDay(plan, day, progress.confirmedDays));
  const lockedDay = !isOwner && prerequisiteMissing;
  const references = index?.referenceIds;
  const referenceId = references?.includes(lessonFragment) ? lessonFragment
    : references?.includes(fragmentLessonId) ? fragmentLessonId : undefined;
  const plannedLesson = plan.find((item) => item.day === day)?.lesson;
  const initialDay = workspace?.selected;
  const dayKey = `${ownerKey}:${day}:${referenceId ?? ''}:${includePractice}`;
  const selected = readyForContent && loadedDay?.key === dayKey ? loadedDay.selected
    : !referenceId && initialDay?.day === day ? initialDay : null;
  const lesson = selected?.lesson;
  const missingPractice = Boolean(includePractice && lesson?.practiceAvailable && !lesson.practice);
  const needsDay = Boolean(
    index && section !== 'plan' && !reviewPage && !lockedDay &&
    (state.ready || requestedDay !== undefined) && plannedLesson && (!lesson || missingPractice),
  );
  const requestKey = !readyForContent ? null : !index ? `${ownerKey}:index` : needsDay ? dayKey : null;
  const activeFailure = failure?.key === requestKey ? failure : null;
  const error = Boolean(activeFailure && !lesson);
  const accessStatus = activeFailure?.status ?? null;
  const deliveredPracticeAccess = missingPractice ? activeFailure ? 'locked' : 'loading' : practiceAccess;

  useEffect(() => {
    if (requestKey === null) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
    const options = { expectedUserId: userId };
    const request = async () => {
      const { fetchCourseDay, fetchCourseIndex } = await import('@/lib/courses/fetch-course');
      signal.throwIfAborted();
      if (requestKey.endsWith(':index')) return fetchCourseIndex(courseId, requiredTier, signal, options);
      return fetchCourseDay(courseId, requiredTier, signal, day, { ...options, includePractice, lessonId: referenceId });
    };
    request().then((result) => {
      if (controller.signal.aborted) return;
      if ('index' in result) setLoadedIndex(result.index);
      else if ('selected' in result) setLoadedDay({ key: requestKey, selected: result.selected });
      else {
        setFailure({ key: requestKey, status: ACCESS_STATUSES.includes(result.status) ? result.status : null });
        return;
      }
      setFailure(null);
    }).catch(() => {
      if (!controller.signal.aborted) setFailure({ key: requestKey, status: null });
    });
    return () => controller.abort();
  }, [requestKey, courseId, requiredTier, userId, day, includePractice, referenceId, retry]);

  useEffect(() => {
    const isValidDay = day >= 0 && day <= coursePublishedDays(courseId);
    if (!index || !state.ready) return;
    // Previewing a locked day must not replace the learner's place in the course.
    if (!prerequisiteMissing && isValidDay && progress.drafts[SELECTED_DAY_KEY] !== String(day))
      saveCourseDraft(courseId, SELECTED_DAY_KEY, String(day));
  }, [courseId, day, index, prerequisiteMissing, progress.drafts, saveCourseDraft, state.ready]);

  const fallbackLanguage = lesson
    ? courseFallbackLanguage([lesson], state.contentLanguage)
    : index?.fallback[state.contentLanguage] ? 'ru' : null;
  const translationNotice = fallbackLanguage
    ? contentFallbackNotice(state.language, fallbackLanguage)
    : null;

  const titles: Record<string, string> = {
    home: copy.home,
    practice: copy.home,
    plan: copy.plan,
    tests: ui.testsInterview,
    interview: ui.testsInterview,
    answers: ui.answersInterview,
    revision: copy.revision,
    'weak-topics': copy.revision,
  };
  const labels = DAY_COPY[state.language];
  const backLink = ['answers', 'tests', 'interview'].includes(section)
    ? { href: courseSectionHref(courseId, 'home', day), label: labels.backToLesson }
    : {
        href: `${courseSectionHref(courseId, 'plan', day)}#${coursePlanDayAnchor(day)}`,
        label: labels.backToPlan,
      };

  function renderSection() {
    // Revision and weak topics are one page: everything worth repeating, in one list.
    if (index && reviewPage) {
      return (
        <Suspense fallback={<LoadingState label={copy.loading} />}>
          <CourseReview
            key={ownerKey}
            courseId={courseId}
            index={index}
            tier={requiredTier}
            userId={userId}
            progress={progress}
            currentDay={statuses.current?.day ?? 1}
          />
        </Suspense>
      );
    }
    if (section === 'plan') {
      return (
        <Suspense fallback={<LoadingState label={copy.loading} />}>
          <CoursePlan
            courseId={courseId}
            isOwner={isOwner}
            finalLink={finalLink}
            days={statuses.days}
            selectedDay={day}
            progress={progress}
          />
        </Suspense>
      );
    }
    return (
      <CourseDay
        courseId={courseId}
        isOwner={isOwner}
        section={section}
        plan={plan}
        days={statuses.days}
        day={day}
        lesson={lesson}
        progress={progress}
        practiceAccess={deliveredPracticeAccess}
        loadingLesson={!lesson && (needsDay || !state.ready)}
      />
    );
  }

  return (
    <section className="course-workspace">
      {section === 'plan' ? (
        <>
          <CourseHeader
            courseId={courseId}
            courseText={courseText}
            section={section}
            title={titles[section]}
            day={day}
            totalDays={plan.length}
            doneDays={doneDays}
          />
          <TrackPath courseId={courseId} language={state.language} />
        </>
      ) : (
        <CourseWorkspaceHeader
          courseId={courseId}
          courseText={courseText}
          compact={reviewPage || ['answers', 'interview', 'tests'].includes(section)}
          title={titles[section]}
          backLink={backLink}
          totalDays={plan.length}
          doneDays={doneDays}
        />
      )}
      {isOwner && (section === 'plan' || reviewPage) && <OwnerEditLink courseId={courseId} />}
      {translationNotice && (
        <p role="note" className="mb-4 text-sm text-muted-foreground">
          {translationNotice}
        </p>
      )}
      {section === 'plan' && <JavaScriptMonths courseId={courseId} language={state.language} />}

      {error ? (
        <CourseAccessGate
          courseId={courseId}
          accessStatus={accessStatus}
          onRetry={() => {
            setFailure(null);
            setRetry((count) => count + 1);
          }}
        />
      ) : !index ? (
        <LoadingState label={copy.loading} />
      ) : (
        <>
          {section === 'plan' && <CourseMaterials files={index.files} />}
          {renderSection()}
          {section === 'home' && lesson && [Math.ceil(plan.length / 3), Math.ceil(2 * plan.length / 3), plan.length].includes(day) && finalLink}
          {section === 'home' && <CourseMaterials files={index.files} />}
          {(section === 'plan' || (section === 'home' && day === 1 && lesson)) && practiceExtras}
        </>
      )}
    </section>
  );
}
