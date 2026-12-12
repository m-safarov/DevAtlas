import { PageTransition } from '@/components/layout/page-transition';
import { PublicToolbar } from '@/components/layout/public-toolbar';
import { getRequestLocale } from '@/lib/request-locale';
import { PUBLIC_COPY } from '@/lib/public-copy';
import { publicPageMetadata } from '@/lib/seo';

export async function generateMetadata() {
  const locale = await getRequestLocale();
  const copy = PUBLIC_COPY[locale].privacy;
  return publicPageMetadata(locale, copy.title, copy.introduction, '/privacy');
}

export default async function PrivacyPage() {
  const copy = PUBLIC_COPY[await getRequestLocale()].privacy;
  return (
    <PageTransition>
      <main className="public-policy">
        <PublicToolbar />
        <h1>{copy.title}</h1>
        <p>{copy.introduction}</p>
        {copy.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </section>
        ))}
        <p>
          <strong>{copy.notice}</strong>
        </p>
      </main>
    </PageTransition>
  );
}
