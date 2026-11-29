import { COPY } from '@/lib/i18n';
import { getRequestLocale } from '@/lib/request-locale';

export default async function LoadingCourse() {
  const locale = await getRequestLocale();
  return (
    <div
      role="status"
      className="panel grid min-h-36 content-center gap-3 p-5 text-muted-foreground"
    >
      <span>{COPY[locale].loading}</span>
      <span
        aria-hidden="true"
        className="h-2 max-w-xs rounded-full bg-muted motion-safe:animate-pulse"
      />
    </div>
  );
}
