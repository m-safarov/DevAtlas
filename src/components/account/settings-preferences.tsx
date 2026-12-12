'use client';

import { useState } from 'react';
import { Download, Globe2, Palette, Database, ListChecks } from 'lucide-react';
import { useLearningStore, useSavedLearning } from '@/stores/learning-store';
import { COPY } from '@/lib/i18n';
import { ACCOUNT_COPY } from '@/lib/account-copy';
import { PageHeading } from '@/components/learning/page-heading';
import { useAccount } from '@/components/account/account-provider';
import { progressSnapshot } from '@/lib/account/progress';
import { INTERFACE_LANGUAGE_NAMES, LOCALES, isInterfaceLocale } from '@/lib/locale';
export function SettingsHeading() {
  const language = useLearningStore((state) => state.language);
  const copy = COPY[language];
  return (
    <PageHeading
      title={copy.settings}
      subtitle={copy.settingsSubtitle}
      back="/profile"
      backLabel={ACCOUNT_COPY[language].profile}
    />
  );
}

export function SettingsPreferences() {
  const state = useSavedLearning();
  const language = useLearningStore((value) => value.language);
  const account = useAccount();
  const copy = COPY[language];
  const [error, setError] = useState('');
  async function exportProgress() {
    try {
      // Capture the same profile as accountId before an asynchronous guest database read.
      const progress = progressSnapshot(state);
      const legacy: Record<string, unknown> = {};
      // Legacy IndexedDB belongs to the original guest, never another account.
      if (!account.user) {
        const { localDb } = await import('@/lib/db/dexie-db');
        for (const table of localDb.tables) legacy[table.name] = await table.toArray();
      }
      const blob = new Blob(
        [
          JSON.stringify(
            {
              version: 3,
              exportedAt: new Date().toISOString(),
              accountId: account.user?.id || null,
              progress,
              legacy,
            },
            null,
            2,
          ),
        ],
        { type: 'application/json' },
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'devatlas-progress.json';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(
        {
          ru: 'Не удалось экспортировать. Данные не удалены.',
          en: 'Export failed. Your data has not been deleted.',
          tg: 'Экспорт нашуд. Маълумоти шумо нест нашудааст.',
        }[language],
      );
    }
  }
  return (
    <section className="panel settings-panel">
      <div className="setting-row">
        <div className="setting-label">
          <Globe2 size={21} />
          <div>
            <h2>{copy.interfaceLanguage}</h2>
          </div>
        </div>
        <select
          aria-label={copy.interfaceLanguage}
          value={state.language}
          onChange={(event) => {
            const language = event.target.value;
            if (isInterfaceLocale(language)) state.setPreferences({ language });
          }}
        >
          {LOCALES.map((locale) => (
            <option key={locale} value={locale}>
              {INTERFACE_LANGUAGE_NAMES[locale]}
            </option>
          ))}
        </select>
      </div>
      <div className="setting-row">
        <div>
          <h2>{copy.learningLanguage}</h2>
          <p>{copy.tajik}</p>
        </div>
        <select
          aria-label={copy.learningLanguage}
          value={state.contentLanguage}
          onChange={(event) => {
            const contentLanguage = event.target.value;
            if (isInterfaceLocale(contentLanguage)) state.setPreferences({ contentLanguage });
          }}
        >
          {LOCALES.map((locale) => (
            <option key={locale} value={locale}>{INTERFACE_LANGUAGE_NAMES[locale]}</option>
          ))}
        </select>
      </div>
      <div className="setting-row">
        <div className="setting-label">
          <ListChecks size={21} />
          <div>
            <h2>{copy.questionsPerDay}</h2>
            <p>{copy.limitHint}</p>
          </div>
        </div>
        <select
          aria-label={copy.questionsPerDay}
          value={state.dailyLimit}
          onChange={(event) =>
            state.setPreferences({ dailyLimit: Number(event.target.value) as 5 | 10 | 15 })
          }
        >
          {[5, 10, 15].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <div className="setting-row">
        <div className="setting-label">
          <Palette size={21} />
          <h2>{copy.theme}</h2>
        </div>
        <select
          aria-label={copy.theme}
          value={state.theme}
          onChange={(event) =>
            state.setPreferences({ theme: event.target.value as 'light' | 'dark' })
          }
        >
          <option value="light">{copy.light}</option>
          <option value="dark">{copy.dark}</option>
        </select>
      </div>
      <div className="setting-row">
        <div className="setting-label">
          <Database size={21} />
          <div>
            <h2>{copy.storage}</h2>
            <p>
              {account.user
                ? {
                    ru: 'Прогресс вашего аккаунта сохраняется в браузере и синхронизируется с облаком.',
                    en: 'Your account progress is cached in this browser and synchronized to the cloud.',
                    tg: 'Пешрафти аккаунт дар браузер нигоҳ дошта шуда, бо абр ҳамоҳанг мешавад.',
                  }[language]
                : copy.storageHint}
            </p>
          </div>
        </div>
        <button className="button subtle" onClick={exportProgress}>
          <Download size={17} />
          {copy.export}
        </button>
      </div>
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
