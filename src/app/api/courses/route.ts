import { revisionsEnabled } from '@/lib/courses/published-revisions';
import { publishedCatalog } from '@/lib/courses/published-catalog';

export async function GET() {
  return Response.json(await publishedCatalog(), {
    headers: { 'Cache-Control': revisionsEnabled() ? 'no-store' : 'public, max-age=60' },
  });
}
