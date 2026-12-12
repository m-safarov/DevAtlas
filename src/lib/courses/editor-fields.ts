import 'server-only';
import { createHash } from 'node:crypto';
import { isInterfaceLocale } from '@/lib/locale';
import type { CourseContent } from './schema';

export type EditorFields = Record<string, string>;
export type Snapshot = { base: string; fields: EditorFields };
export type PublishedRow = { record_id: string; published: Snapshot | null };
export type EditorRecord = { id: string; title: string; fields: EditorFields };

export function digestFields(fields: EditorFields) {
  return createHash('sha256')
    .update(JSON.stringify(Object.entries(fields).sort(([a], [b]) => a.localeCompare(b, 'en'))))
    .digest('hex');
}

export function makeSnapshot(base: EditorFields, fields: EditorFields): Snapshot {
  for (const [name, text] of Object.entries(fields)) {
    if (!Object.hasOwn(base, name) || typeof text !== 'string' || !text.trim() || text.length > 32_000 || text.includes('\0'))
      throw new Error('invalid_fields');
  }
  return {
    base: digestFields(base),
    fields: Object.fromEntries(
      Object.entries(fields).filter(([name, text]) => base[name] !== text),
    ),
  };
}

/** Ignore stale, malformed or unrecognized fields instead of displacing the source curriculum. */
export function publishedFields(base: EditorFields, snapshot?: Snapshot | null): EditorFields | undefined {
  if (!snapshot || snapshot.base !== digestFields(base) || !snapshot.fields || typeof snapshot.fields !== 'object' || Array.isArray(snapshot.fields)) return;
  for (const [key, value] of Object.entries(snapshot.fields)) {
    if (!Object.hasOwn(base,key) || typeof value !== 'string' || !value.trim() || value.length > 32_000 || value.includes('\0')) return;
  }
  return snapshot.fields;
}

// Only existing author-facing prose is editable. IDs, URLs, option order, answer keys,
// executable tests, scoring, prerequisites and published language coverage stay structural.
function visitText(
  value: unknown,
  path: string,
  visit: (key: string, text: string) => string,
): unknown {
  if (Array.isArray(value)) return value.map((item, i) => visitText(item, `${path}.${i}`, visit));
  if (!value || typeof value !== 'object') return value;
  const item = value as Record<string, unknown>;
  if (typeof item.tg === 'string' && typeof item.ru === 'string') {
    return Object.fromEntries(
      Object.entries(item).map(([key, text]) => [
        key,
        isInterfaceLocale(key) && typeof text === 'string' ? visit(`${path}.${key}`, text) : text,
      ]),
    );
  }
  return Object.fromEntries(
    Object.entries(item).map(([key, child]) => [
      key, key === 'execution' || key === 'rubric' ? child : visitText(child, `${path}.${key}`, visit),
    ]),
  );
}

type Lesson = CourseContent['lessons'][number];
type Part = 'lesson' | 'practice' | 'quiz';
export function lessonRecord(lesson: Lesson, part: Part, edits?: EditorFields) {
  const fields: EditorFields = {};
  const next = { ...lesson };
  const visit = (key: string, text: string) => {
    fields[key] = text;
    return edits && Object.hasOwn(edits, key) ? edits[key] : text;
  };
  function read<K extends keyof Lesson>(key: K) {
    if (lesson[key] !== undefined) next[key] = visitText(lesson[key], key, visit) as Lesson[K];
  }
  if (part === 'lesson') {
    read('title');
    read('summary');
    read('sections');
    read('learningFlow');
  }
  if (part === 'practice') read('practice');
  if (part === 'quiz') {
    read('questions');
    if (lesson.interview) {
      next.interview = {
        ...lesson.interview,
        question: visitText(
          lesson.interview.question,
          'interview.question',
          visit,
        ) as typeof lesson.interview.question,
      };
    }
  }
  return { id: part + '/' + lesson.id, title: lesson.title.ru, fields, lesson: next };
}

export function applyLessonRevisions(course: CourseContent, rows: PublishedRow[]): CourseContent {
  if (!rows.length) return course;
  const byId = new Map(rows.map((r) => [r.record_id, r.published]));
  return {
    ...course,
    lessons: course.lessons.map((original) => {
      let lesson = original;
      for (const part of ['lesson', 'quiz', 'practice'] as const) {
        const snapshot = byId.get(part + '/' + original.id);
        if (!snapshot) continue;
        const record = lessonRecord(lesson, part);
        const changes = publishedFields(record.fields, snapshot);
        if (changes && Object.keys(changes).length) lesson = lessonRecord(lesson, part, changes).lesson;
      }
      return lesson;
    }),
  };
}
