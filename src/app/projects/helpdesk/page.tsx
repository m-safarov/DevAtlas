import { HelpdeskScreen } from '@/components/projects/helpdesk-screen';
import { HELPDESK_CHAPTERS } from '@/content/projects/helpdesk';
import type { PublicHelpdeskChapter } from '@/lib/projects/helpdesk-client';
import { HELPDESK_COPY, HELPDESK_PATH } from '@/lib/projects/helpdesk-copy';
import { getRequestLocale } from '@/lib/request-locale';
import { publicPageMetadata } from '@/lib/seo';

export async function generateMetadata() {
  const locale = await getRequestLocale();
  const copy = HELPDESK_COPY[locale];
  return publicPageMetadata(locale, copy.name, copy.description, HELPDESK_PATH);
}

const publicChapters: PublicHelpdeskChapter[] = HELPDESK_CHAPTERS.filter(
  (chapter) => chapter.plan === 'start',
).map(({ id, minutes, content }) => ({
  id,
  minutes,
  content: {
    en: {
      title: content.en.title,
      outcome: content.en.outcome,
      sections: content.en.sections,
      checks: content.en.checks,
    },
    ru: {
      title: content.ru.title,
      outcome: content.ru.outcome,
      sections: content.ru.sections,
      checks: content.ru.checks,
    },
    tg: {
      title: content.tg.title,
      outcome: content.tg.outcome,
      sections: content.tg.sections,
      checks: content.tg.checks,
    },
  },
}));

export default async function HelpdeskPage({
  searchParams,
}: {
  searchParams: Promise<{ chapter?: string | string[] }>;
}) {
  const { chapter } = await searchParams;
  return (
    <HelpdeskScreen
      publicChapters={publicChapters}
      initialChapter={typeof chapter === 'string' ? chapter : undefined}
    />
  );
}
