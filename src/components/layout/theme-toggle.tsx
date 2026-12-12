'use client';

import { Moon, Sun } from 'lucide-react';
import { COPY } from '@/lib/i18n';
import { useLearningStore } from '@/stores/learning-store';

export function ThemeToggle() {
  const language = useLearningStore((state) => state.language);
  const theme = useLearningStore((state) => state.theme);
  const setPreferences = useLearningStore((state) => state.setPreferences);
  const ready = useLearningStore((state) => state.ready);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = `${COPY[language].theme} · ${COPY[language][next]}`;

  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      title={label}
      aria-label={label}
      disabled={!ready}
      onClick={() => setPreferences({ theme: next })}
    >
      <Sun size={19} className="theme-sun" aria-hidden="true" />
      <Moon size={19} className="theme-moon" aria-hidden="true" />
    </button>
  );
}
