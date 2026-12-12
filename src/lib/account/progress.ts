import { COURSE_IDS, type CourseId, type ImportedCourseId } from '@/lib/courses/ids';
import { bookmarkKey, courseBookmarkTarget, type BookmarkEdit } from '@/lib/bookmarks';
import { DEFAULT_CONTENT_LOCALE, migrateSavedLocale } from '@/lib/locale';

// Storage switches and Zustand writes are synchronous. Decode only known fields,
// including on the server, without loading the form validator on public routes.
type Reader<T> = (value: unknown) => T;
function invalid(): never {
  throw new TypeError('Invalid learning progress');
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}
function fields<T extends Record<string, Reader<unknown>>>(readers: T) {
  return (value: unknown) => {
    const input = object(value);
    return Object.fromEntries(
      Object.entries(readers).map(([key, read]) => [
        key,
        read(Object.hasOwn(input, key) ? input[key] : undefined),
      ]),
    ) as { [K in keyof T]: ReturnType<T[K]> };
  };
}
function record<T>(read: Reader<T>, validateKey?: Reader<unknown>): Reader<Record<string, T>> {
  return (value) =>
    Object.fromEntries(
      Object.entries(object(value)).map(([key, item]) => {
        validateKey?.(key);
        return [key, read(item)];
      }),
    );
}
function list<T>(read: Reader<T>, max = Infinity): Reader<T[]> {
  return (value) => {
    if (!Array.isArray(value) || value.length > max) invalid();
    return Array.from(value, (item) => read(item));
  };
}
function fallback<T>(read: Reader<T>, initial: T): Reader<T> {
  return (value) => read(value === undefined ? initial : value);
}
function choice<const T extends readonly (number | string)[]>(values: T): Reader<T[number]> {
  return (value) => (values.some((item) => item === value) ? (value as T[number]) : invalid());
}
const text =
  (max: number, min = 0) =>
  (value: unknown) =>
    typeof value === 'string' && value.length >= min && value.length <= max ? value : invalid();
const bool = (value: unknown) => (typeof value === 'boolean' ? value : invalid());
const nonnegative = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : invalid();
const integer =
  (min = 0, max = Number.MAX_SAFE_INTEGER) =>
  (value: unknown) => {
    const n = nonnegative(value);
    return Number.isSafeInteger(n) && n >= min && n <= max ? n : invalid();
  };
const id = text(200, 1);
const ids = fallback(list(id), []);
const clock = fallback(record(nonnegative), {});
const courseId = choice(COURSE_IDS);
const answer = fields({
  questionId: id,
  topicId: id,
  mode: choice(['learn', 'test', 'interview', 'revision']),
  correct: bool,
  answer: text(30000),
  date: text(30),
});
const review = fields({ questionId: id, topicId: id, due: text(30), repetitions: integer() });
const submission = fields({
  day: integer(1),
  date: text(30),
  score: integer(0, 100),
  answers: list(
    fields({ id, mode: choice(['test', 'interview']), correct: bool, answer: text(1500) }),
    100,
  ),
});
const study = {
  dailySets: fallback(record(list(id)), {}),
  studied: ids,
  answers: fallback(record(answer), {}),
  reviews: fallback(record(review), {}),
  awards: clock,
  completedTopics: ids,
  completedPractice: ids,
  confirmedDays: ids,
  daySubmissions: fallback(record(submission, id), {}),
  drafts: fallback(record(text(200000)), {}),
  // Question ids answered correctly in test mode at least once — durable mastery
  // evidence, distinct from the per-day review answers which reset by date.
  masteredQuestions: ids,
  notes: fallback(list(fields({ id, title: text(1000), content: text(200000) })), []),
  draftClock: clock,
  noteClock: clock,
  deletedNotes: clock,
  reviewClock: clock,
  studySeconds: fallback(record(integer()), {}),
};
const readStudy = fields(study);
export const studyProgressSchema = { parse: readStudy };
export type CourseProgress = ReturnType<typeof readStudy>;
export type DaySubmission = CourseProgress['daySubmissions'][string];
export const emptyCourseProgress = () => readStudy({});
function readBookmark(value: unknown): BookmarkEdit & { at: number } {
  const item = object(value);
  return {
    courseId: courseId(item.courseId),
    ...(item.day === undefined ? {} : { day: integer(1, 1000)(item.day) }),
    // React days are numbered within a month.
    ...(item.month === undefined ? {} : { month: integer(1, 2)(item.month) }),
    title: fallback(text(300), '')(item.title),
    at: nonnegative(item.at),
  };
}
// A malformed saved bookmark is dropped on its own instead of making the whole profile unreadable.
function bookmarks(value: unknown) {
  const saved: Record<string, ReturnType<typeof readBookmark>> = {};
  if (value && typeof value === 'object')
    for (const [key, entry] of Object.entries(value)) {
      try {
        const parsed = readBookmark(entry);
        if (key === bookmarkKey(parsed)) saved[key] = parsed;
      } catch {
        continue;
      }
    }
  return saved;
}
const visibility = fields({ hidden: bool, at: nonnegative });
function savedLanguage(value: unknown) {
  return migrateSavedLocale(value, typeof navigator === 'undefined' ? [] : navigator.languages);
}
const readLanguage = (value: unknown) => savedLanguage(value) ?? invalid();
const readProgress = fields({
  ...study,
  // Migrate removed language choices before validating the saved profile.
  language: fallback(readLanguage, 'ru'),
  contentLanguage: fallback(readLanguage, DEFAULT_CONTENT_LOCALE),
  dailyLimit: fallback(choice([5, 10, 15]), 10),
  activeMonth: fallback(integer(1, 3), 1),
  theme: fallback(choice(['light', 'dark']), 'light'),
  selectedCourse: fallback(courseId, 'react'),
  courseChosen: fallback(bool, false),
  courses: (value: unknown = {}): Partial<Record<ImportedCourseId, CourseProgress>> =>
    record(readStudy, (key) => (courseId(key) === 'react' ? invalid() : key))(value),
  // Courses removed from "My courses". Progress is kept; the newest change wins on sync.
  courseVisibility: (
    value: unknown = {},
  ): Partial<Record<CourseId, ReturnType<typeof visibility>>> =>
    record(visibility, courseId)(value),
  preferenceClock: clock,
  // Saved courses and lesson days, keyed by bookmarkKey(). The newer change wins on sync.
  bookmarks,
  deletedBookmarks: clock,
});
export function progressSnapshot(value: unknown) {
  const input = object(value);
  // The current language field takes precedence over the legacy locale key.
  if (!Object.hasOwn(input, 'language') && Object.hasOwn(input, 'locale')) {
    const language = savedLanguage(input.locale);
    if (language) return readProgress({ ...input, language });
  }
  return readProgress(input);
}
export type Progress = ReturnType<typeof progressSnapshot>;
export const emptyProgress = () => progressSnapshot({});
export const progressSchema = {
  parse: progressSnapshot,
  safeParse(value: unknown) {
    try {
      return { success: true, data: progressSnapshot(value) } as const;
    } catch (error) {
      return { success: false, error } as const;
    }
  },
};
export function accountStorageKey(userId: string | null) {
  return userId ? `react-mentor-account-v1:${userId}` : 'react-mentor-learning-v2';
}

/** Apply a desired bookmark state without changing its clock when it is already correct. */
export function updateBookmark(
  { bookmarks, deletedBookmarks }: Pick<Progress, 'bookmarks' | 'deletedBookmarks'>,
  edit: BookmarkEdit,
  saved: boolean,
): Pick<Progress, 'bookmarks' | 'deletedBookmarks'> {
  const key = bookmarkKey(edit);
  const existing = bookmarks[key];
  if (Boolean(existing) === saved) return { bookmarks, deletedBookmarks };

  if (!saved) {
    const next = { ...bookmarks };
    delete next[key];
    return {
      bookmarks: next,
      deletedBookmarks: { ...deletedBookmarks, [key]: Math.max(Date.now(), existing.at + 1) },
    };
  }

  const target =
    edit.day === undefined
      ? courseBookmarkTarget(edit.courseId)
      : {
          courseId: edit.courseId,
          day: edit.day,
          ...(edit.courseId === 'react' ? { month: edit.month ?? 1 } : {}),
        };

  return {
    bookmarks: {
      ...bookmarks,
      [key]: {
        ...target,
        title: edit.title.slice(0, 300),
        at: Math.max(Date.now(), (deletedBookmarks[key] ?? 0) + 1),
      },
    },
    deletedBookmarks,
  };
}

/** Monotonic achievements, timestamped edits/deletions; never add XP twice. */
export function mergeProgress(remote: Progress, local: Progress): Progress {
  const merged = { ...remote, ...mergeStudyProgress(remote, local) };
  for (const key of [
    'language',
    'contentLanguage',
    'dailyLimit',
    'activeMonth',
    'theme',
    'selectedCourse',
    'courseChosen',
  ] as const) {
    if ((local.preferenceClock[key] || 0) > (remote.preferenceClock[key] || 0))
      Object.assign(merged, { [key]: local[key] });
  }
  merged.preferenceClock = maxClocks(remote.preferenceClock, local.preferenceClock);
  merged.courseVisibility = { ...remote.courseVisibility };
  for (const [courseId, value] of Object.entries(local.courseVisibility)) {
    const key = courseId as keyof typeof local.courseVisibility;
    if (value && (!merged.courseVisibility[key] || value.at > merged.courseVisibility[key]!.at))
      merged.courseVisibility[key] = value;
  }
  merged.courses = { ...remote.courses };
  for (const [courseId, value] of Object.entries(local.courses)) {
    const key = courseId as keyof typeof local.courses;
    merged.courses[key] = mergeStudyProgress(remote.courses[key] || emptyCourseProgress(), value!);
  }
  merged.deletedBookmarks = maxClocks(remote.deletedBookmarks, local.deletedBookmarks);
  const bookmarks = { ...remote.bookmarks };
  for (const [key, value] of Object.entries(local.bookmarks))
    if (!bookmarks[key] || value.at > bookmarks[key].at) bookmarks[key] = value;
  merged.bookmarks = Object.fromEntries(
    Object.entries(bookmarks).filter(
      ([key, value]) => value.at > (merged.deletedBookmarks[key] ?? -1),
    ),
  );
  return merged;
}
export function mergeStudyProgress(remote: CourseProgress, local: CourseProgress): CourseProgress {
  const merged = { ...remote };
  for (const key of [
    'studied',
    'completedTopics',
    'completedPractice',
    'confirmedDays',
    'masteredQuestions',
  ] as const)
    merged[key] = [...new Set([...remote[key], ...local[key]])];
  merged.answers = { ...local.answers, ...remote.answers };
  merged.daySubmissions = { ...local.daySubmissions, ...remote.daySubmissions };
  for (const [key, submission] of Object.entries(local.daySubmissions ?? {}))
    if (submission.date < (remote.daySubmissions?.[key]?.date ?? '\uffff'))
      merged.daySubmissions[key] = submission;
  // The immutable original result and its exam records must come from the same attempt.
  // Keep that attempt's topic and local calendar date; normal dated retries merge separately.
  for (const [lessonId, submission] of Object.entries(merged.daySubmissions)) {
    const original = submission === local.daySubmissions[lessonId] ? local : remote;
    for (const submitted of submission.answers) {
      const key = `day:${lessonId}:${submitted.mode}:${submitted.id}`;
      const record = original.answers[key];
      if (record)
        merged.answers[key] = {
          ...record,
          questionId: submitted.id,
          mode: submitted.mode,
          answer: submitted.answer,
          correct: submitted.correct,
        };
    }
  }
  merged.dailySets = { ...local.dailySets, ...remote.dailySets };
  for (const key of ['awards', 'studySeconds'] as const) {
    merged[key] = { ...remote[key] };
    for (const [id, value] of Object.entries(local[key]))
      merged[key][id] = Math.max(value, remote[key][id] || 0);
  }
  merged.drafts = { ...remote.drafts };
  for (const [id, code] of Object.entries(local.drafts))
    if (
      !Object.hasOwn(remote.drafts, id) ||
      (local.draftClock[id] || 0) > (remote.draftClock[id] || 0)
    )
      merged.drafts[id] = code;
  merged.draftClock = maxClocks(remote.draftClock, local.draftClock);
  merged.reviews = { ...remote.reviews };
  for (const [id, record] of Object.entries(local.reviews))
    if (!remote.reviews[id] || (local.reviewClock[id] || 0) > (remote.reviewClock[id] || 0))
      merged.reviews[id] = record;
  merged.reviewClock = maxClocks(remote.reviewClock, local.reviewClock);
  merged.noteClock = maxClocks(remote.noteClock, local.noteClock);
  merged.deletedNotes = maxClocks(remote.deletedNotes, local.deletedNotes);
  const notes = new Map(remote.notes.map((note) => [note.id, note]));
  for (const note of local.notes)
    if (!notes.has(note.id) || (local.noteClock[note.id] || 0) > (remote.noteClock[note.id] || 0))
      notes.set(note.id, note);
  merged.notes = [...notes.values()].filter(
    (note) =>
      !Object.hasOwn(merged.deletedNotes, note.id) ||
      merged.noteClock[note.id] > merged.deletedNotes[note.id],
  );
  return merged;
}
function maxClocks(a: Record<string, number>, b: Record<string, number>) {
  const result = { ...a };
  for (const [key, value] of Object.entries(b)) result[key] = Math.max(value, a[key] || 0);
  return result;
}

/** Courses the learner has started: any saved progress, or the chosen course. */
export function startedCourses(
  progress: Pick<
    Progress,
    'courseChosen' | 'selectedCourse' | 'completedTopics' | 'answers' | 'courses'
  >,
): CourseId[] {
  const ids = new Set<CourseId>();
  if (progress.courseChosen) ids.add(progress.selectedCourse);
  if (progress.completedTopics?.length || Object.keys(progress.answers ?? {}).length)
    ids.add('react');
  for (const [courseId, value] of Object.entries(progress.courses ?? {}))
    if (
      value &&
      (value.completedTopics.length ||
        value.completedPractice.length ||
        Object.keys(value.answers).length ||
        Object.keys(value.drafts).length)
    )
      ids.add(courseId as CourseId);
  return [...ids];
}
export const courseHidden = (progress: Pick<Progress, 'courseVisibility'>, id: CourseId) =>
  progress.courseVisibility?.[id]?.hidden === true;
