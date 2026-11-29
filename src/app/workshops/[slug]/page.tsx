import { notFound } from 'next/navigation';
import { WorkshopPlayer } from '@/components/workshops/workshop-player';
import { findWorkshop } from '@/content/workshops/workshops-data';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const workshop = findWorkshop(slug);
  return workshop
    ? publicPageMetadata(
        locale,
        workshop.title[locale],
        workshop.summary[locale],
        `/workshops/${slug}`,
      )
    : {};
}

export default async function WorkshopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const workshop = findWorkshop(slug);
  if (!workshop) notFound();
  return <WorkshopPlayer workshop={workshop} />;
}
