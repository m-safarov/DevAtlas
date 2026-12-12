import { NextResponse } from 'next/server';
import type { Locale } from '@/lib/locale';
import { getRequestLocale } from '@/lib/request-locale';

const message = {
  en: 'On your phone, sign in to the same account using Google or email. Old pairing codes no longer work.',
  ru: 'Войдите в тот же аккаунт на телефоне через Google или email. Старые коды подключения больше не поддерживаются.',
  tg: 'Дар телефон ҳам бо ҳамон ҳисоби Google ё ҳамон почтаи электронӣ ворид шавед. Рамзҳои кӯҳнаи пайвастшавӣ дигар кор намекунанд.',
} satisfies Record<Locale, string>;

// Retire the old demo/shared-workspace pairing endpoint. A device signs into
// its owner's account; a caller-supplied userId can never grant membership.
export async function retiredPairing() {
  const locale = await getRequestLocale();
  return NextResponse.json({ error: message[locale] }, { status: 410 });
}
