/** Locale negotiation is UI personalization, never an authorization signal. */
export const LOCALE_COOKIE = 'react-mentor-locale';
export const LOCALES = ['en', 'ru', 'tg'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
/** Original lesson text and tutor replies for clients without a lesson language. */
export const DEFAULT_CONTENT_LOCALE: Locale = 'tg';
export type ActiveInterfaceLocale = Locale;
export type InterfaceLocale = Locale;
export type ContentLocale = Locale;
export const INTERFACE_LANGUAGE_NAMES: Record<ActiveInterfaceLocale, string> = {
  en: 'English',
  ru: 'Русский',
  tg: 'Тоҷикӣ',
};

/** Interface languages that older versions offered. Saved values are migrated, never rejected. */
const REMOVED_LOCALES = ['es', 'uk', 'ja', 'ko'] as const;

export function isInterfaceLocale(value: unknown): value is ActiveInterfaceLocale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Only a single, supported language can override the interface for one link. */
export function localeFromLink(query: Pick<URLSearchParams, 'getAll'>): Locale | null {
  const values = query.getAll('lang');
  return values.length === 1 && isInterfaceLocale(values[0]) ? values[0] : null;
}

export function contentLocaleFor(locale: InterfaceLocale): ContentLocale {
  return locale;
}

const countryLocales: Record<string, ActiveInterfaceLocale> = {
  RU: 'ru',
  US: 'en',
  TJ: 'tg',
};

/** q=0 entries must not be selected. Unsupported languages fall through. */
export function localeFromAcceptLanguage(value: string | null | undefined): ActiveInterfaceLocale {
  if (!value) return DEFAULT_LOCALE;
  const preferred = value
    .split(',')
    .map((item, index) => {
      const [tag, ...parts] = item.trim().split(';');
      const qPart = parts.find((part) => /^q=/i.test(part.trim()));
      const q = qPart ? Number(qPart.trim().slice(2)) : 1;
      const language = tag?.trim().toLowerCase().split('-')[0];
      return { index, language, q };
    })
    .filter((item) => Number.isFinite(item.q) && item.q > 0 && item.q <= 1)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const item of preferred) {
    if (isInterfaceLocale(item.language)) return item.language;
  }
  return DEFAULT_LOCALE;
}

/**
 * Turns a saved language into a supported one. Supported values stay as they are.
 * A removed language becomes the first supported language from the browser list,
 * otherwise English. Anything else is null.
 */
export function migrateSavedLocale(
  value: unknown,
  browserLanguages: readonly string[] = [],
): ActiveInterfaceLocale | null {
  if (isInterfaceLocale(value)) return value;
  if (typeof value !== 'string') return null;
  const language = value.toLowerCase().split('-')[0];
  return REMOVED_LOCALES.some((removed) => removed === language)
    ? localeFromAcceptLanguage(browserLanguages.join(','))
    : null;
}

export function negotiateLocale(input: {
  country?: string | null;
  cloudflareCountry?: string | null;
  acceptLanguage?: string | null;
  savedLocale?: string | null;
}): ActiveInterfaceLocale {
  const saved = migrateSavedLocale(input.savedLocale, [input.acceptLanguage ?? '']);
  if (saved) return saved;
  // When Cloudflare proxies a domain, Vercel sees the proxy's country.
  // Prefer Cloudflare's visitor country when it provides one.
  const country = (input.cloudflareCountry?.trim() || input.country?.trim() || '').toUpperCase();
  if (Object.hasOwn(countryLocales, country)) return countryLocales[country];
  return localeFromAcceptLanguage(input.acceptLanguage);
}

export function getManualLocale(): ActiveInterfaceLocale | null {
  if (typeof document === 'undefined') return null;
  const found = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(LOCALE_COOKIE + '='));
  const value = found?.slice(LOCALE_COOKIE.length + 1) || null;
  return migrateSavedLocale(value, navigator.languages);
}

export function persistManualLocale(locale: ActiveInterfaceLocale) {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
