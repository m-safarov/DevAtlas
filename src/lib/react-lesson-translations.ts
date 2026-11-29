import { contentLocaleFor, type InterfaceLocale } from './locale';
import type { ContentLanguage } from './translate';

export type ReactLessonTranslations = Record<'ru' | 'en', Record<string, string>>;

export function translateReactLesson(
  translations: ReactLessonTranslations | undefined,
  text: string,
  language: ContentLanguage,
) {
  if (!translations || language === 'tg') return text;
  const dictionary = translations[language];
  return Object.hasOwn(dictionary, text) ? dictionary[text] : text;
}

export function localizedReactLessonTitle(
  translations: ReactLessonTranslations | undefined,
  topic: { title: string; titleRu: string },
  language: InterfaceLocale,
) {
  return language === 'ru'
    ? topic.titleRu
    : translateReactLesson(translations, topic.title, contentLocaleFor(language));
}
