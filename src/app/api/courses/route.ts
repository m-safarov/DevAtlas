import { catalogCourseStatuses } from '@/lib/courses/catalog-status';

export function GET() {
  return Response.json(catalogCourseStatuses(), {
    headers: { 'Cache-Control': 'public, max-age=60' },
  });
}
