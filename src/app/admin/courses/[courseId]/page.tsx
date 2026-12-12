import { notFound } from 'next/navigation';
import { getAdminPageSession } from '@/lib/account/admin-page-session';
import { isCourseId } from '@/lib/courses/ids';
import { ContentEditor } from '@/components/admin/content-editor';
export default async function CourseEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ day?: string; month?: string; record?: string }>;
}) {
  if (!(await getAdminPageSession()).ok) notFound();
  const [{ courseId }, query] = await Promise.all([params, searchParams]);
  if (!isCourseId(courseId)) notFound();
  const paramsForRecord = new URLSearchParams();
  if (typeof query.record === 'string') paramsForRecord.set('record', query.record);
  else if (typeof query.day === 'string' && /^[1-9]\d{0,2}$/.test(query.day)) {
    paramsForRecord.set(
      'day',
      String(Number(query.day) + (courseId === 'react' && query.month === '2' ? 30 : 0)),
    );
  }
  const path = '/api/admin/content/' + courseId + '?' + paramsForRecord;
  return <ContentEditor key={path} path={path} courseId={courseId} />;
}
