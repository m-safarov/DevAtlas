'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { learningView, LearningViewContext, useLearningStore } from '@/stores/learning-store';
import { localeFromLink, persistManualLocale, type ActiveInterfaceLocale } from '@/lib/locale';

// Isolate the query reader so the public pages can still be prerendered.
function LinkLanguage({ onChange }: { onChange: (locale: ActiveInterfaceLocale | null) => void }) {
  const lang = localeFromLink(useSearchParams());
  useLayoutEffect(() => {
    onChange(lang);
  }, [lang, onChange]);
  return null;
}

/** Shown when saved progress in this browser could not be read. */
const STORAGE_ERROR: Record<ActiveInterfaceLocale, string> = {
  ru: 'Не удалось прочитать сохранённые данные. Не очищайте браузер.',
  tg: 'Маълумоти нигоҳдошташуда хонда нашуд. Маълумоти браузерро тоза накунед.',
  en: 'Saved data could not be read. Do not clear your browser data.',
};

export function LearningProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale: ActiveInterfaceLocale;
}) {
  const language = useLearningStore((state) => state.language);
  const ready = useLearningStore((state) => state.ready);
  const chosenAt = useLearningStore((state) => state.preferenceClock.language);
  const theme = useLearningStore((state) => state.theme);
  const storageError = useLearningStore((state) => state.storageError);
  const [linkLanguage, setLinkLanguage] = useState<ActiveInterfaceLocale | null>(null);
  const view = useMemo(() => learningView(linkLanguage), [linkLanguage]);
  const displayLanguage = linkLanguage ?? (ready ? language : initialLocale);
  useEffect(() => {
    document.documentElement.lang = displayLanguage;
    if (ready) {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem('devatlas-theme', theme);
      } catch {
        /* Presentation can still follow the in-memory preference. */
      }
    }
  }, [displayLanguage, theme, ready]);
  // Older account caches may predate the manual-choice cookie. Sync only an
  // explicit stored choice; automatic geo defaults must never become a lock.
  useEffect(() => {
    if (ready && chosenAt) persistManualLocale(language);
  }, [language, ready, chosenAt]);
  return (
    <LearningViewContext.Provider value={view}>
      <Suspense fallback={null}>
        <LinkLanguage onChange={setLinkLanguage} />
      </Suspense>
      {storageError && (
        <div role="alert" className="storage-alert">
          {STORAGE_ERROR[displayLanguage]}
        </div>
      )}
      {children}
    </LearningViewContext.Provider>
  );
}
