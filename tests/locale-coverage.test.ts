import { describe, expect, it } from 'vitest';
import { COPY } from '@/lib/i18n';
import { PUBLIC_COPY } from '@/lib/public-copy';
import { AUTH_COPY } from '@/lib/auth-copy';
import { ACCOUNT_COPY, localizedAuthError } from '@/lib/account-copy';
import { LEARNING_UI_COPY, contentFallbackNotice } from '@/lib/learning-ui-copy';
import { courseText, courseTextLanguage } from '@/lib/courses/schema';
import { publicLanguageLinks, sitemapEntries } from '@/lib/seo';
import { LOCALES, INTERFACE_LANGUAGE_NAMES } from '@/lib/locale';

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,shape(item)]));
  expect(typeof value).toBe('string');
  expect((value as string).trim()).not.toBe('');
  return 'text';
}

describe('supported interface languages', () => {
  for (const [name, dictionary] of Object.entries({ COPY, PUBLIC_COPY, AUTH_COPY, ACCOUNT_COPY, LEARNING_UI_COPY })) {
    it(`${name} contains every nonempty interface key in all supported languages`, () => {
      for (const locale of LOCALES) {
        expect(shape(dictionary[locale])).toEqual(shape(dictionary.ru));
      }
    });
  }

  it('offers exactly English, Russian and Tajik under their native names', () => {
    expect([...LOCALES]).toEqual(['en', 'ru', 'tg']);
    expect(INTERFACE_LANGUAGE_NAMES).toEqual({ en: 'English', ru: 'Русский', tg: 'Тоҷикӣ' });
  });

  it('publishes the same language alternatives in the sitemap and the page head', () => {
    const base = new URL('https://devatlas.example');
    for (const path of ['/', '/courses'] as const) {
      const links = publicLanguageLinks(path);
      expect(Object.keys(links)).toEqual([...LOCALES, 'x-default']);
      const entry = sitemapEntries(base).find(({ url }) => url === new URL(path, base).href);
      expect(entry?.alternates?.languages).toEqual(
        Object.fromEntries(Object.entries(links).map(([key, url]) => [key, new URL(url, base).href])),
      );
    }
  });

  it('has no hidden languages in the interface dictionaries', () => {
    for (const dictionary of [LEARNING_UI_COPY, ACCOUNT_COPY, COPY])
      expect(Object.keys(dictionary).sort()).toEqual([...LOCALES]);
  });

  it('names the language that really shows in the untranslated-lesson note', () => {
    expect(courseTextLanguage({tg:'т',ru:'р'},'en')).toBe('ru');
    expect(courseTextLanguage({tg:'т',ru:'р',en:'e'},'en')).toBe('en');
    expect(courseTextLanguage({tg:'т',ru:'р'},'tg')).toBe('tg');
    expect(courseText({tg:'т',ru:'р'},'en')).toBe('р');
    expect(contentFallbackNotice('en','ru')).toContain('shown in Russian');
    expect(contentFallbackNotice('en','en')).toContain('shown in English');
    expect(contentFallbackNotice('en','tg')).toContain('shown in Tajik');
    expect(contentFallbackNotice('ru','en')).toContain('показаны на английском');
    expect(contentFallbackNotice('tg','en')).toContain('ба англисӣ');
    expect(contentFallbackNotice('tg','ru')).toContain('русӣ');
    for (const locale of LOCALES) for (const language of LOCALES)
      expect(contentFallbackNotice(locale,language)).not.toContain('{language}');
  });

  it('shows localized authentication errors without leaking provider details', () => {
    expect(localizedAuthError({code:'invalid_credentials',message:'sensitive server details'},'login','tg')).toBe('Воридшавӣ имкон нашуд. Email ва рамзро санҷед.');
    expect(localizedAuthError({status:429,message:'sensitive server details'},'login','en')).toBe('Too many attempts. Wait and try again.');
  });
});
