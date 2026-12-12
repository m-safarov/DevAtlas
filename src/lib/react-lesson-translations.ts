import { contentLocaleFor, type InterfaceLocale } from './locale';
import type { ContentLanguage } from './translate';

// Several topics use identical Tajik prompts. Published edits belong to a single
// field and must never change another topic or a grading option with the same text.
export type ReactFieldEdits = Record<string, Record<ContentLanguage, string>>;
export type ReactLessonTranslations = Record<'ru' | 'en', Record<string, string>> & {
  edits?: ReactFieldEdits;
};

export function translateReactLesson(
  translations: ReactLessonTranslations | undefined,
  text: string,
  language: ContentLanguage,
  field?: string,
) {
  const edited = field && translations?.edits?.[field];
  if (edited) return edited[language];
  if (!translations || language === 'tg') return text;
  const dictionary = translations[language];
  return Object.hasOwn(dictionary, text) ? dictionary[text] : text;
}

export function localizedReactLessonTitle(
  translations: ReactLessonTranslations | undefined,
  topic: { id?: string; title: string; titleRu: string },
  language: InterfaceLocale,
) {
  return language === 'ru'
    ? topic.titleRu
    : translateReactLesson(translations, topic.title, contentLocaleFor(language), topic.id + '.title');
}
