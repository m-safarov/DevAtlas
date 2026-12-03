import { notFound } from 'next/navigation';
import { LabScreen } from '@/components/labs/lab-screen';
import { LAB_LISTINGS } from '@/lib/labs/listings';
import { labPath } from '@/lib/labs/market-copy';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ project?: string | string[] }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const lab = LAB_LISTINGS.find((item) => item.slug === slug);
  if (!lab) notFound();
  const locale = await getRequestLocale();
  return publicPageMetadata(locale, lab.title[locale], lab.summary[locale], labPath(slug));
}

export default async function LabPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const lab = LAB_LISTINGS.find((item) => item.slug === slug);
  if (!lab) notFound();
  return <LabScreen lab={lab} openFinal={(await searchParams)?.project === '1'} />;
}
