'use client';

import { createContext, useContext } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LearningQuestion } from '@/content/course';
import learningIndex from '@/content/learning-index.json';
import { chooseDailyQuestions, dateKey, nextReview, type StudyMode } from '@/lib/learning';
import {
  accountStorageKey,
  emptyProgress,
  emptyCourseProgress,
  progressSnapshot,
  updateBookmark,
  type CourseProgress,
  type DaySubmission,
  type Progress,
} from '@/lib/account/progress';
import type { CourseId, ImportedCourseId } from '@/lib/courses/ids';
import { bookmarkKey, type BookmarkTarget } from '@/lib/bookmarks';
import { courseDayReady, type CoursePlanDay, type CoursePlanLesson } from '@/lib/courses/plan';
import { blockingCourseDay, gradeCourseDay } from '@/lib/courses/strict-attempt';
import { contentLocaleFor, persistManualLocale, type ActiveInterfaceLocale } from '@/lib/locale';
import { canConfirmReactDay } from './react-day-progress';
import { flushPendingStudyTime } from './study-time';

/** Saved progress could not be read; the provider shows a localized warning. */
const STORAGE_READ_FAILED = 'read-failed';

export { registerStudyTimeFlush } from './study-time';

interface LearningState extends Progress {
  ready: boolean;
  /** Empty, or STORAGE_READ_FAILED when saved progress could not be read. */
  storageError: string;
  setPreferences: (
    values: Partial<
      Pick<LearningState, 'language' | 'contentLanguage' | 'dailyLimit' | 'activeMonth' | 'theme'>
    >,
  ) => void;
  ensureDailySet: (month: number, today?: string) => string[];
  markStudied: (questionId: string) => void;
  recordAnswer: (
    question: Pick<LearningQuestion, 'id' | 'topicId'>,
    mode: StudyMode,
    correct: boolean,
    answer: string,
    today?: string,
  ) => void;
  completeTopic: (topicId: string) => void;
  completePractice: (practiceId: string, verified: boolean) => void;
  confirmCourseDay: (
    courseId: ImportedCourseId,
    day: number,
    plan: CoursePlanDay[],
    practiceRequired?: boolean,
  ) => boolean;
  confirmReactDay: (month: number, day: number) => boolean;
  submitCourseDay: (
    courseId: CourseId,
    day: number,
    plan: CoursePlanDay<CoursePlanLesson>[],
    choices: Record<string, number>,
    written: string,
    react?: { month: number; studied: readonly string[]; topicIds: Record<string, string> },
  ) => DaySubmission | null;
  saveDraft: (id: string, code: string) => void;
  saveNote: (note: { id: string; title: string; content: string }) => void;
  deleteNote: (id: string) => void;
  addStudySeconds: (seconds: number, courseId?: CourseId) => void;
  chooseCourse: (courseId: CourseId) => void;
  /** Removes a course from "My courses" without deleting its progress. */
  hideCourse: (courseId: CourseId) => void;
  restoreCourse: (courseId: CourseId) => void;
  completeCourseLesson: (courseId: ImportedCourseId, lessonId: string) => void;
  recordCourseAnswer: (
    courseId: ImportedCourseId,
    question: { id: string; topicId: string },
    mode: StudyMode,
    correct: boolean,
    answer: string,
  ) => void;
  saveCourseNote: (
    courseId: ImportedCourseId,
    note: { id: string; title: string; content: string },
  ) => void;
  deleteCourseNote: (courseId: ImportedCourseId, id: string) => void;
  completeCoursePractice: (
    courseId: ImportedCourseId,
    lessonId: string,
    verified?: boolean,
  ) => void;
  saveCourseDraft: (courseId: ImportedCourseId, id: string, code: string) => void;
  /** Saves a course or lesson day, or removes it when it is already saved. */
  toggleBookmark: (target: BookmarkTarget & { title: string }) => void;
  removeBookmark: (key: string) => void;
}

// Settings and exports must read the saved profile, even when a link localizes the page.
export const useSavedLearning = create<LearningState>()(
  persist(
    (set, get) => {
      /** Progress of one course. A course that was never opened starts empty. */
      const courseProgress = (courseId: ImportedCourseId) =>
        get().courses[courseId] || emptyCourseProgress();
      /** Saves changed fields of one course's progress. */
      const updateCourse = (courseId: ImportedCourseId, changes: Partial<CourseProgress>) =>
        set({
          courses: { ...get().courses, [courseId]: { ...courseProgress(courseId), ...changes } },
        });

      return {
        ...emptyProgress(),
        ready: false,
        storageError: '',
        setPreferences(values) {
          if (values.language) {
            persistManualLocale(values.language);
            // A manual choice supersedes this link, including on reload.
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              if (url.searchParams.has('lang')) {
                url.searchParams.delete('lang');
                window.history.replaceState(null, '', url);
              }
            }
          }
          set({
            ...values,
            preferenceClock: {
              ...get().preferenceClock,
              ...Object.fromEntries(Object.keys(values).map((key) => [key, Date.now()])),
            },
          });
        },
        ensureDailySet(month, today = dateKey()) {
          const key = `${today}-${month}`;
          const current = get();
          if (current.dailySets[key]) return current.dailySets[key];
          const ids = chooseDailyQuestions(
            learningIndex.questions,
            month,
            current.dailyLimit,
            current.studied,
            Object.values(current.reviews),
            today,
          );
          set({ dailySets: { ...current.dailySets, [key]: ids } });
          return ids;
        },
        markStudied(questionId) {
          const current = get();
          if (current.studied.includes(questionId)) return;
          set({
            studied: [...current.studied, questionId],
            awards: { ...current.awards, [`learn:${questionId}`]: 2 },
          });
        },
        recordAnswer(question, mode, correct, answer, today = dateKey()) {
          const current = get();
          const key = `${today}:${mode}:${question.id}`;
          const previous = current.answers[key];
          if (previous && (mode !== 'interview' || previous.correct)) return;
          const awards = { ...current.awards };
          if (correct) awards[`${mode}:${question.id}`] = mode === 'test' ? 10 : 5;
          set({
            answers: {
              ...current.answers,
              [key]: {
                questionId: question.id,
                topicId: question.topicId,
                mode,
                correct,
                answer,
                date: today,
              },
            },
            awards,
            reviews: {
              ...current.reviews,
              [question.id]: nextReview(
                current.reviews[question.id],
                question.id,
                question.topicId,
                correct,
                today,
              ),
            },
            reviewClock: { ...current.reviewClock, [question.id]: Date.now() },
          });
        },
        completeTopic(topicId) {
          const current = get();
          if (current.completedTopics.includes(topicId)) return;
          set({
            completedTopics: [...current.completedTopics, topicId],
            awards: { ...current.awards, [`lesson:${topicId}`]: 5 },
          });
        },
        completePractice(practiceId, verified) {
          const current = get();
          const points = verified ? 20 : 4;
          if (
            current.completedPractice.includes(practiceId) &&
            (current.awards[`practice:${practiceId}`] || 0) >= points
          )
            return;
          set({
            completedPractice: [...new Set([...current.completedPractice, practiceId])],
            awards: {
              ...current.awards,
              [`practice:${practiceId}`]: Math.max(
                points,
                current.awards[`practice:${practiceId}`] || 0,
              ),
            },
          });
        },
        confirmCourseDay(courseId, day, plan, practiceRequired = true) {
          // Any day can be confirmed, in any order, once its own lesson and practice are done.
          const progress = courseProgress(courseId);
          const item = plan.find((entry) => entry.day === day);
          if (
            !item ||
            progress.confirmedDays.includes(String(day)) ||
            !courseDayReady(
              item,
              progress.completedTopics,
              progress.completedPractice,
              practiceRequired,
            )
          )
            return false;
          updateCourse(courseId, { confirmedDays: [...progress.confirmedDays, String(day)] });
          return true;
        },
        confirmReactDay(month, day) {
          if (!canConfirmReactDay(get(), month, day)) return false;
          set({ confirmedDays: [...get().confirmedDays, `${month}:${day}`] });
          return true;
        },
        submitCourseDay(courseId, day, plan, choices, written, react) {
          if (courseId === 'react' && !react) return null;
          const progress = courseId === 'react' ? get() : courseProgress(courseId);
          const item = plan.find((entry) => entry.day === day);
          if (!item || !('sections' in item.lesson)) return null;
          const completed =
            courseId === 'react' && react
              ? react.studied.every((id) => progress.completedTopics.includes(id))
              : progress.completedTopics.includes(item.lesson.id);
          const confirmed =
            courseId === 'react' && react
              ? progress.confirmedDays
                  .filter((id) => id.startsWith(react.month + ':'))
                  .map((id) => id.split(':')[1])
              : progress.confirmedDays;
          if (!get().ready || !completed || blockingCourseDay(plan, day, confirmed))
            return null;
          if (
            react?.month === 2 &&
            Array.from({ length: 30 }, (_, index) => '1:' + (index + 1)).some(
              (id) => !progress.confirmedDays.includes(id),
            )
          )
            return null;
          const existing = progress.daySubmissions?.[item.lesson.id];
          if (existing) return existing;
          const answers = gradeCourseDay(item.lesson, day, choices, written);
          const today = dateKey();
          const now = new Date();
          const result: DaySubmission = {
            day,
            date: now.toISOString(),
            score: answers.length
              ? Math.round(
                  (100 * answers.filter((answer) => answer.correct).length) / answers.length,
                )
              : 0,
            answers,
          };
          const records = { ...progress.answers };
          const reviews = { ...progress.reviews };
          const clocks = { ...progress.reviewClock };
          const mastered = new Set(progress.masteredQuestions);
          for (const answer of answers) {
            const topicId = react?.topicIds[answer.id] ?? item.lesson.id;
            records[`day:${item.lesson.id}:${answer.mode}:${answer.id}`] = {
              questionId: answer.id,
              topicId,
              mode: answer.mode,
              correct: answer.correct,
              answer: answer.answer,
              date: today,
            };
            reviews[answer.id] = nextReview(
              reviews[answer.id],
              answer.id,
              topicId,
              answer.correct,
              today,
            );
            clocks[answer.id] = now.getTime();
            if (answer.mode === 'test' && answer.correct) mastered.add(answer.id);
          }
          const changes = {
            daySubmissions: { ...progress.daySubmissions, [item.lesson.id]: result },
            confirmedDays: [
              ...new Set([
                ...progress.confirmedDays,
                react ? `${react.month}:${day}` : String(day),
              ]),
            ],
            answers: records,
            reviews,
            reviewClock: clocks,
            masteredQuestions: [...mastered],
          };
          if (courseId === 'react') set(changes);
          else updateCourse(courseId, changes);
          return result;
        },
        saveDraft(id, code) {
          set({
            drafts: { ...get().drafts, [id]: code },
            draftClock: { ...get().draftClock, [id]: Date.now() },
          });
        },
        saveNote(note) {
          set({
            notes: [note, ...get().notes.filter((item) => item.id !== note.id)],
            noteClock: { ...get().noteClock, [note.id]: Date.now() },
          });
        },
        deleteNote(id) {
          set({
            notes: get().notes.filter((item) => item.id !== id),
            deletedNotes: { ...get().deletedNotes, [id]: Date.now() },
          });
        },
        addStudySeconds(seconds, courseId) {
          // Time counts for the whole profile and, except React, for the course itself.
          const today = dateKey();
          const state = get();
          const course = courseId || state.selectedCourse;
          const studySeconds = {
            ...state.studySeconds,
            [today]: (state.studySeconds[today] || 0) + seconds,
          };
          if (course === 'react') {
            set({ studySeconds });
            return;
          }
          const progress = courseProgress(course);
          const courseSeconds = {
            ...progress.studySeconds,
            [today]: (progress.studySeconds[today] || 0) + seconds,
          };
          // One update, so the profile and the course time never disagree.
          set({
            studySeconds,
            courses: { ...state.courses, [course]: { ...progress, studySeconds: courseSeconds } },
          });
        },
        hideCourse(courseId) {
          set({
            courseVisibility: {
              ...get().courseVisibility,
              [courseId]: { hidden: true, at: Date.now() },
            },
          });
        },
        restoreCourse(courseId) {
          set({
            courseVisibility: {
              ...get().courseVisibility,
              [courseId]: { hidden: false, at: Date.now() },
            },
          });
        },
        chooseCourse(selectedCourse) {
          if (selectedCourse !== get().selectedCourse) flushPendingStudyTime();
          const visibility = get().courseVisibility;
          set({
            selectedCourse,
            courseChosen: true,
            courseVisibility: visibility[selectedCourse]?.hidden
              ? { ...visibility, [selectedCourse]: { hidden: false, at: Date.now() } }
              : visibility,
            preferenceClock: {
              ...get().preferenceClock,
              selectedCourse: Date.now(),
              courseChosen: Date.now(),
            },
          });
        },
        saveCourseDraft(courseId, id, code) {
          const progress = courseProgress(courseId);
          updateCourse(courseId, {
            drafts: { ...progress.drafts, [id]: code },
            draftClock: { ...progress.draftClock, [id]: Date.now() },
          });
        },
        completeCourseLesson(courseId, lessonId) {
          const progress = courseProgress(courseId);
          if (progress.completedTopics.includes(lessonId)) return;
          updateCourse(courseId, {
            completedTopics: [...progress.completedTopics, lessonId],
            awards: { ...progress.awards, ['lesson:' + lessonId]: 5 },
          });
        },
        recordCourseAnswer(courseId, question, mode, correct, answer) {
          const progress = courseProgress(courseId);
          const today = dateKey();
          const key = `${today}:${mode}:${question.id}`;
          // A wrong answer never blocks a retry; once correct, the attempt is recorded.
          if (progress.answers[key]?.correct) return;
          const masteredNow =
            mode === 'test' && correct && !progress.masteredQuestions.includes(question.id);
          updateCourse(courseId, {
            answers: {
              ...progress.answers,
              [key]: {
                questionId: question.id,
                topicId: question.topicId,
                mode,
                correct,
                answer,
                date: today,
              },
            },
            awards: correct
              ? { ...progress.awards, [`${mode}:${question.id}`]: mode === 'test' ? 10 : 5 }
              : progress.awards,
            masteredQuestions: masteredNow
              ? [...progress.masteredQuestions, question.id]
              : progress.masteredQuestions,
            reviews: {
              ...progress.reviews,
              [question.id]: nextReview(
                progress.reviews[question.id],
                question.id,
                question.topicId,
                correct,
                today,
              ),
            },
            reviewClock: { ...progress.reviewClock, [question.id]: Date.now() },
          });
        },
        saveCourseNote(courseId, note) {
          const progress = courseProgress(courseId);
          updateCourse(courseId, {
            notes: [note, ...progress.notes.filter((item) => item.id !== note.id)],
            noteClock: { ...progress.noteClock, [note.id]: Date.now() },
          });
        },
        deleteCourseNote(courseId, id) {
          const progress = courseProgress(courseId);
          updateCourse(courseId, {
            notes: progress.notes.filter((item) => item.id !== id),
            deletedNotes: { ...progress.deletedNotes, [id]: Date.now() },
          });
        },
        completeCoursePractice(courseId, lessonId, verified = false) {
          // Verified practice is worth 20 XP, self-checked practice 4; an upgrade replaces the lower award.
          const progress = courseProgress(courseId);
          const points = verified ? 20 : 4;
          const awardKey = 'practice:' + lessonId;
          if (
            progress.completedPractice.includes(lessonId) &&
            (progress.awards[awardKey] || 0) >= points
          )
            return;
          updateCourse(courseId, {
            completedPractice: [...new Set([...progress.completedPractice, lessonId])],
            awards: {
              ...progress.awards,
              [awardKey]: Math.max(points, progress.awards[awardKey] || 0),
            },
          });
        },
        toggleBookmark(target) {
          const key = bookmarkKey(target);
          set(updateBookmark(get(), target, !get().bookmarks[key]));
        },
        removeBookmark(key) {
          const saved = get().bookmarks[key];
          if (saved) set(updateBookmark(get(), saved, false));
        },
      };
    },
    {
      name: 'react-mentor-learning-v2',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize(state) {
        return progressSnapshot(state);
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error) useSavedLearning.setState({ storageError: STORAGE_READ_FAILED });
      },
    },
  ),
);

// A link can change the interface for this page without changing the learner's
// profile. Storage, sync and getState() always see the original preferences.
export function learningView(language: ActiveInterfaceLocale | null) {
  if (!language) return (state: LearningState) => state;
  // React requires a stable snapshot for consumers that select the entire store.
  const views = new WeakMap<LearningState, LearningState>();
  return (state: LearningState) => {
    if (state.language === language) return state;
    const cached = views.get(state);
    if (cached) return cached;
    const view = { ...state, language };
    views.set(state, view);
    return view;
  };
}

export const LearningViewContext = createContext(learningView(null));

function useLearningView(): LearningState;
function useLearningView<T>(select: (state: LearningState) => T): T;
function useLearningView<T>(select?: (state: LearningState) => T) {
  const view = useContext(LearningViewContext);
  return useSavedLearning((state) => select ? select(view(state)) : view(state));
}

export const useLearningStore = Object.assign(useLearningView, useSavedLearning);

// Flush the current scope, then read the target cache BEFORE resetting it.
// A reset must never overwrite another
// account's cache; guest data remains under its original key and is not imported.
export function switchLearningAccount(userId: string | null, initialLocale?: ActiveInterfaceLocale) {
  flushPendingStudyTime();
  const name = accountStorageKey(userId);
  let progress = emptyProgress();
  let storageError = '';
  let hadSavedProgress = false;
  try {
    const cached = localStorage.getItem(name);
    if (cached) {
      progress = progressSnapshot(JSON.parse(cached).state);
      hadSavedProgress = true;
    }
  } catch {
    storageError = STORAGE_READ_FAILED;
  }
  // Apply geo only to a genuinely new profile. Saved languages always win.
  if (!hadSavedProgress && !storageError) {
    const locale = initialLocale;
    if (locale)
      progress = { ...progress, language: locale, contentLanguage: contentLocaleFor(locale) };
  }
  useLearningStore.persist.setOptions({
    name,
    storage: storageError
      ? { getItem: () => null, setItem: () => {}, removeItem: () => {} }
      : createJSONStorage(() => localStorage),
  });
  useLearningStore.setState({ ...progress, ready: true, storageError });
}
