import 'server-only';
import { connection } from 'next/server';
import { cache } from 'react';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import type { PublishedRow } from './editor-fields';
import type { CourseId } from './ids';

export function revisionsEnabled() {
  return process.env.DEVATLAS_CONTENT_REVISIONS === '1';
}

export async function publishedLessonRevisions(
  ids: readonly CourseId[],
  metadataOnly = false,
): Promise<Map<CourseId, PublishedRow[]>> {
  const byCourse = new Map<CourseId, PublishedRow[]>();
  if (!revisionsEnabled() || !ids.length) return byCourse;
  await connection();
  try {
    return await readPublishedLessons(ids, metadataOnly);
  } catch {
    // A missing optional revision table must not suppress the verified base curriculum.
    console.warn('Course revisions unavailable. Using the base curriculum.');
    return byCourse;
  }
}

async function readPublishedLessons(ids: readonly CourseId[], metadataOnly: boolean) {
  const byCourse = new Map<CourseId, PublishedRow[]>();
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('content_storage_unavailable');
  // Supabase limits a PostgREST page to 1000 rows. Preserve every published record.
  for (let offset = 0; ; offset += 500) {
    const query = admin
      .from('devatlas_content_records')
      .select('course_id,record_id,published')
      .in('course_id', [...ids])
      .not('published', 'is', null);
    if(metadataOnly) query.eq('record_id','course');
    const result = await query.order('course_id')
      .order('record_id')
      .range(offset, offset + 499);
    if (result.error) throw new Error('content_storage_unavailable');
    for (const row of result.data) {
      const id = row.course_id as CourseId;
      const records = byCourse.get(id) ?? [];
      records.push({ record_id: row.record_id, published: row.published });
      byCourse.set(id, records);
    }
    if (result.data.length < 500) return byCourse;
  }
}
// One render (including page metadata) must use a single release, never an older
// title with a newer lesson. React's request cache is not shared between users.
export const publishedRevisions = cache(async (id: CourseId): Promise<PublishedRow[]> => {
  return (await publishedLessonRevisions([id])).get(id) ?? [];
});
