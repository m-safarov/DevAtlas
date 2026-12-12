import { describe, expect, it, vi } from 'vitest';
import { POST as connect } from '@/app/api/pair/connect/route';
import { POST as create } from '@/app/api/pair/create/route';
import { LOCALES, type Locale } from '@/lib/locale';
import { getRequestLocale } from '@/lib/request-locale';

vi.mock('@/lib/request-locale', () => ({ getRequestLocale: vi.fn() }));

const expected = {
  en: 'Old pairing codes no longer work.',
  ru: 'Старые коды подключения больше не поддерживаются.',
  tg: 'Рамзҳои кӯҳнаи пайвастшавӣ дигар кор намекунанд.',
} satisfies Record<Locale, string>;

describe.each([['create', create], ['connect', connect]] as const)('retired /api/pair/%s', (_, post) => {
  it.each(LOCALES)('returns only a localized 410 error in %s', async (locale) => {
    vi.mocked(getRequestLocale).mockResolvedValueOnce(locale);
    const response = await post();
    expect(response.status).toBe(410);
    expect(await response.json()).toEqual({ error: expect.stringContaining(expected[locale]) });
  });
});
