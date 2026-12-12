import 'server-only';
import { LOCALES } from '@/lib/locale';
import { courseDescription, courseDisplayName } from '@/lib/catalog-copy';
import { publishedFields, type EditorFields, type PublishedRow } from './editor-fields';
import type { CourseId } from './ids';

export function courseRecord(id: CourseId) {
  const fields: EditorFields = {};
  for (const lang of LOCALES) {
    fields['title.' + lang] = courseDisplayName(id, lang);
    fields['description.' + lang] = courseDescription(id, lang);
  }
  return { id: 'course', title: courseDisplayName(id, 'ru'), fields };
}

export function publishedCourseText(id: CourseId, rows: PublishedRow[]) {
  const snapshot = rows.find((row) => row.record_id === 'course')?.published;
  return snapshot ? publishedFields(courseRecord(id).fields, snapshot) ?? {} : {};
}
